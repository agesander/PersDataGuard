/*
 * PersData Guard — content script.
 * 1) Перехватывает вставку (paste) в поля ввода и проверяет текст на персданные.
 * 2) Перед отправкой (Enter / кнопка «Отправить») проверяет содержимое поля.
 * 3) Показывает значок с числом находок у активного поля.
 */
(() => {
  'use strict';
  if (window.__pdgLoaded) return;
  window.__pdgLoaded = true;

  const P = globalThis.PDGuard;
  if (!P) return;
  const I = globalThis.PDI18n;
  const t = (k, v) => (I ? I.t(k, v) : k);

  let settings = P.mergeSettings({});
  let memory = P.emptyMemory();   // хэши вручную скрытых фраз
  let exclMemory = P.emptyMemory();   // хэши исключений (не скрывать)
  let detector = P.createDetector(settings, memory, exclMemory);
  const rebuild = () => { detector = P.createDetector(settings, memory, exclMemory); };
  const masker = P.createMasker();
  const host = location.hostname.toLowerCase();
  let totalMasked = 0;
  let lastEditable = null;
  let dialogOpen = false;
  // Значения, которые пользователь разрешил оставить «как есть» на этой странице.
  const approved = new Set();
  const norm = v => v.toLowerCase().replace(/\s+/g, ' ').trim();
  function approve(findings) {
    findings.forEach(f => approved.add(norm(f.value)));
  }
  // Поиск персданных без уже сделанных замен и разрешённых значений.
  function findPD(text) {
    const auto = detector.detect(text, masker.replacements()).filter(f => !approved.has(norm(f.value)));
    if (!manualTerms.size) return auto;
    const reps = masker.replacements();
    const man = manualFindings(text, Array.from(manualTerms)).filter(f => !reps.some(r => r.toLowerCase().includes(f.value.toLowerCase()) && text.includes(r)));
    return man.length ? P.mergeFindings(auto.concat(man), text) : auto;
  }
  const mode = () => settings.replaceMode;
  const modeText = () => t(settings.replaceMode === 'fake' ? 'mode.fake' : 'mode.tags');

  function hostMatches(list) {
    return (list || []).some(d => {
      d = String(d).toLowerCase().trim().replace(/^\*\./, '');
      return d && (host === d || host.endsWith('.' + d));
    });
  }
  function active() { return settings.enabled && !hostMatches(settings.disabledSites); }
  function sendCheckActive() {
    if (!active() || settings.sendCheck === 'off') return false;
    return settings.sendCheck === 'all' || hostMatches(settings.aiSites);
  }

  function applySettings(s) {
    settings = P.mergeSettings(s || {});
    if (I) I.setLang(settings.uiLang);
    rebuild();
    if (!active()) hideBadge();
  }
  browser.storage.local.get(['settings', 'phraseMemory', 'excludeMemory']).then((r) => {
    if (r.phraseMemory) memory = r.phraseMemory;
    if (r.excludeMemory) exclMemory = r.excludeMemory;
    applySettings(r.settings);
  }).catch(() => {});
  browser.storage.onChanged.addListener((ch, area) => {
    if (area !== 'local') return;
    if (ch.phraseMemory) memory = ch.phraseMemory.newValue || P.emptyMemory();
    if (ch.excludeMemory) exclMemory = ch.excludeMemory.newValue || P.emptyMemory();
    if (ch.settings) applySettings(ch.settings.newValue);
    else if (ch.phraseMemory || ch.excludeMemory) rebuild();
  });

  // Таблица замен хранится в фоновом скрипте расширения (по вкладке), а не на странице,
  // чтобы сайт не мог её прочитать и чтобы она пережила перезагрузку страницы.
  browser.runtime.sendMessage({ type: 'pdg:loadMap' }).then(r => { if (r && r.entries) masker.load(r.entries); }).catch(() => {});
  function persistMap() {
    browser.runtime.sendMessage({ type: 'pdg:saveMap', entries: masker.entries(), count: totalMasked }).catch(() => {});
  }

  browser.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (!msg || window !== window.top) return false;
    if (msg.type === 'pdg:getState') { sendResponse({ host, active: active(), entries: masker.entries(), totalMasked }); return false; }
    if (msg.type === 'pdg:clearMap') { masker.clear(); totalMasked = 0; persistMap(); sendResponse(true); return false; }
    return false;
  });

  // ---------- работа с полями ввода ----------
  const TEXT_INPUTS = new Set(['text', 'search', 'email', 'tel', 'url', '']);
  function isTextField(el) {
    return el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && TEXT_INPUTS.has((el.getAttribute('type') || '').toLowerCase())));
  }
  function getEditable(t) {
    if (t && t.nodeType !== 1) t = t.parentElement;
    if (!t || t.nodeType !== 1) return null;
    if (isTextField(t)) return t;
    if (!t.isContentEditable) return null;
    let el = t;
    while (el.parentElement && el.parentElement.isContentEditable) el = el.parentElement;
    return el;
  }
  function getText(el) { return isTextField(el) ? el.value : (el.innerText || ''); }

  function saveSelection(el) {
    if (isTextField(el)) return { s: el.selectionStart, e: el.selectionEnd };
    const sel = window.getSelection();
    if (sel && sel.rangeCount && el.contains(sel.getRangeAt(0).commonAncestorContainer)) return { range: sel.getRangeAt(0).cloneRange() };
    return null;
  }
  function restoreSelection(el, saved) {
    el.focus();
    if (!saved) return;
    if (isTextField(el)) { try { el.setSelectionRange(saved.s, saved.e); } catch (e) { /* noop */ } return; }
    if (saved.range) { const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(saved.range); }
  }

  function insertText(el, text) {
    let ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (e) { ok = false; }
    if (ok) return;
    if (isTextField(el)) {
      const s = el.selectionStart, e = el.selectionEnd;
      el.setRangeText(text, s, e, 'end');
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      const sel = window.getSelection();
      if (!sel.rangeCount) return;
      const r = sel.getRangeAt(0);
      r.deleteContents();
      const node = document.createTextNode(text);
      r.insertNode(node);
      r.setStartAfter(node); r.collapse(true);
      sel.removeAllRanges(); sel.addRange(r);
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    }
  }

  // Заменить найденные значения прямо в поле, сохраняя остальной текст и форматирование.
  function maskInPlace(el, findings) {
    el.focus();
    if (isTextField(el)) {
      const text = el.value;
      const masked = masker.mask(text, findings, mode());
      const sorted = findings.slice().sort((a, b) => b.start - a.start);
      for (const f of sorted) {
        el.setSelectionRange(f.start, f.end);
        insertText(el, masker.tagFor(f.cat, f.value, mode()));
      }
      if (el.value !== masked) { // редактор не принял посимвольную замену — заменяем целиком
        el.select(); insertText(el, masked);
      }
      return;
    }
    // contenteditable: ищем значения в текстовых узлах
    const values = Array.from(new Set(findings.map(f => f.value)));
    const tagOf = new Map(findings.map(f => [f.value, masker.tagFor(f.cat, f.value, mode())]));
    let guard = 0;
    for (const v of values.sort((a, b) => b.length - a.length)) {
      while (guard++ < 500) {
        const r = findInTextNodes(el, v);
        if (!r) break;
        const sel = window.getSelection();
        sel.removeAllRanges(); sel.addRange(r);
        insertText(el, tagOf.get(v));
      }
    }
    // То, что разбито на несколько узлов (разное форматирование), — заменяем весь текст.
    const rest = findPD(getText(el)).filter(f => values.includes(f.value));
    if (rest.length) {
      const masked = masker.mask(getText(el), rest, mode());
      const sel = window.getSelection();
      const r = document.createRange();
      r.selectNodeContents(el);
      sel.removeAllRanges(); sel.addRange(r);
      insertText(el, masked);
    }
  }

  function findInTextNodes(root, value) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const i = n.nodeValue.indexOf(value);
      if (i >= 0) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + value.length); return r; }
    }
    return null;
  }

  function report() {
    persistMap();
  }

  // ---------- UI (shadow DOM) ----------
  let ui = null;
  const CSS = `
    :host { all: initial; }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
    .ov { position: fixed; inset: 0; background: rgba(15,23,42,.45); display: flex; align-items: center; justify-content: center; z-index: 2147483647; }
    .dlg { background: #fff; color: #0f172a; width: min(640px, 94vw); max-height: 86vh; overflow: auto; border-radius: 14px;
           box-shadow: 0 20px 50px rgba(0,0,0,.3); padding: 20px 22px; font-size: 14px; line-height: 1.45; }
    .dlg h2 { margin: 0 0 6px; font-size: 17px; display: flex; gap: 8px; align-items: center; }
    .dlg p { margin: 0 0 12px; color: #475569; }
    .grp { margin: 6px 0; }
    .grp b { display: inline-block; margin-right: 6px; font-size: 11.5px; text-transform: uppercase; letter-spacing: .04em; color: #b45309; margin-bottom: 4px; }
    .chip { display: inline-block; background: #fef3c7; border: 1px solid #fcd34d; border-radius: 6px; padding: 1px 7px; margin: 2px 4px 2px 0;
            font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; vertical-align: middle; }
    .prev { background: #f1f5f9; border-radius: 8px; padding: 8px 10px; font-family: ui-monospace, Consolas, monospace; font-size: 12.5px;
            white-space: pre-wrap; word-break: break-word; max-height: 130px; overflow: auto; margin: 0; color: #334155; }
    .src { border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 10px; max-height: 170px; overflow: auto; white-space: pre-wrap; word-break: break-word;
           font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; user-select: none; -moz-user-select: none; cursor: text; color: #1e293b; }
    .src span.pd { background: #fde68a; border-radius: 3px; }
    .src span.man { background: #bfdbfe; border-radius: 3px; }
    .src span.exc { background: #e2e8f0; color: #64748b; text-decoration: line-through; border-radius: 3px; }
    .src span.pd { cursor: pointer; }
    .chip-exc { background: #f1f5f9; border-color: #cbd5e1; color: #64748b; text-decoration: line-through; }
    .exc-grp b { color: #475569; }
    .chip .x.ex { color: #b45309; }
    .src span.sel { background: #93c5fd; outline: 1px solid #2563eb; }
    .lbl { font-size: 12px; color: #64748b; margin: 12px 0 4px; }
    .selbar { min-height: 26px; display: flex; gap: 6px; align-items: center; flex-wrap: wrap; font-size: 12.5px; margin-top: 6px; color: #334155; }
    .selbar .muted { color: #94a3b8; }
    button.sm { padding: 3px 10px; font-size: 12.5px; }
    .chip-man { background: #dbeafe; border-color: #93c5fd; }
    .chip .x, button.x { border: none; background: transparent; padding: 0 0 0 5px; font-size: 11px; color: #1d4ed8; cursor: pointer; }
    .man-grp b { color: #1d4ed8; }
    .rem { display: flex; gap: 6px; align-items: center; margin-top: 12px; font-size: 12.5px; color: #475569; cursor: pointer; }
    .rem input { margin: 0; }
    .btns { display: flex; gap: 8px; justify-content: flex-end; margin-top: 16px; flex-wrap: wrap; }
    button { border: 1px solid #cbd5e1; background: #fff; color: #0f172a; border-radius: 8px; padding: 8px 14px; font-size: 14px; cursor: pointer; }
    button:hover { background: #f8fafc; }
    button.pri { background: #16a34a; border-color: #16a34a; color: #fff; }
    button.pri:hover { background: #15803d; }
    button.warn { color: #b91c1c; border-color: #fca5a5; }
    button:focus-visible { outline: 3px solid #93c5fd; outline-offset: 1px; }
    .toast { position: fixed; right: 18px; bottom: 18px; z-index: 2147483647; background: #0f172a; color: #f8fafc; border-radius: 10px;
             padding: 10px 14px; font-size: 13.5px; max-width: 380px; box-shadow: 0 10px 30px rgba(0,0,0,.3); display: flex; gap: 10px; align-items: center; }
    .toast button { background: transparent; color: #93c5fd; border: none; padding: 2px 4px; font-size: 13px; }
    .badge { position: fixed; z-index: 2147483646; background: #f59e0b; color: #fff; border-radius: 999px; padding: 2px 9px 2px 7px; font-size: 12px;
             font-weight: 600; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.25); user-select: none; border: none; }
    .badge:hover { background: #d97706; }
    .badge.ok { background: #dcfce7; color: #15803d; border: 1.5px solid #16a34a; padding: 1px 6px; }
    .badge.ok:hover { background: #bbf7d0; }
  `;
  function getUI() {
    if (ui && ui.host.isConnected) return ui;
    const hostEl = document.createElement('pdg-guard-ui');
    const root = hostEl.attachShadow({ mode: 'closed' });
    let styled = false;
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
      root.adoptedStyleSheets = [sheet];
      styled = true;
    } catch (e) { /* fallback ниже */ }
    // Дублируем обычным <style>: в Firefox adoptedStyleSheets из content script работает не во всех версиях.
    const st = document.createElement('style'); st.textContent = CSS; root.appendChild(st);
    void styled;
    (document.body || document.documentElement).appendChild(hostEl);
    ui = { host: hostEl, root };
    return ui;
  }

  function h(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
    }
    for (const k of kids) if (k != null) e.append(k);
    return e;
  }

  function trunc(s, n) { s = s.replace(/\s+/g, ' '); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  function findingsBlock(findings, onExclude) {
    const box = h('div');
    for (const g of P.summarize(findings)) {
      const uniq = Array.from(new Set(g.values));
      const grp = h('div', { class: 'grp' }, h('b', {}, `${t('cat.' + g.cat)} — ${g.values.length}`));
      uniq.slice(0, 8).forEach(v => grp.append(h('span', { class: 'chip', title: v }, trunc(v, 48),
        onExclude ? h('button', { class: 'x ex', title: t('dlg.excludeChip'), onclick: (e) => { e.stopPropagation(); onExclude(v); } }, '✕') : null)));
      if (uniq.length > 8) grp.append(h('span', {}, t('dlg.more', { n: uniq.length - 8 })));
      box.append(grp);
    }
    return box;
  }

  // buttons: [{id, text, cls}] ; первый с cls 'pri' — по Enter
  // Ручное добавление: фразы, которые пользователь сам отметил для маскировки на этой странице.
  const manualTerms = new Set();
  function manualFindings(text, terms) {
    const out = [];
    const low = text.toLowerCase();
    for (const t of terms) {
      const tl = t.toLowerCase();
      if (!tl.trim()) continue;
      let i = low.indexOf(tl);
      while (i >= 0) { out.push({ cat: 'custom', start: i, end: i + t.length, value: text.slice(i, i + t.length) }); i = low.indexOf(tl, i + tl.length); }
    }
    return out;
  }

  // source: исходный текст — показываем его, двойной щелчок по слову (или по выделенной протягиванием фразе) добавляет её к маскируемому.
  // describe(findings) — строка с описанием, makePreview(findings) — предпросмотр.
  // Результат — { id, findings, manual, saveManual }
  function showDialog({ title, describe, findings, makePreview, buttons, source }) {
    buttons = buttons.filter(Boolean);
    return new Promise((resolve) => {
      const { root } = getUI();
      dialogOpen = true;
      const prevFocus = document.activeElement;
      let done = false;
      let cur = findings.slice();
      const added = [];
      const excluded = [];   // значения, которые пользователь решил не скрывать
      const isExc = v => excluded.some(x => norm(x) === norm(v));
      const finish = (id) => {
        if (done) return; done = true;
        dialogOpen = false;
        ov.remove();
        document.removeEventListener('keydown', onKey, true);
        document.removeEventListener('mouseup', onUp, true);
        resolve({ id, findings: cur, manual: added.slice(), saveManual: !!saveCb.checked, excluded: excluded.slice(), saveExcl: !!exclCb.checked });
        if (id === 'cancel' && prevFocus && prevFocus.focus) try { prevFocus.focus(); } catch (e) { /* noop */ }
      };
      const saveCb = h('input', { type: 'checkbox' });
      saveCb.checked = true;
      const exclCb = h('input', { type: 'checkbox' });
      exclCb.checked = true;
      const btnEls = buttons.map(b => h('button', { class: b.cls || '', onclick: (e) => { e.stopPropagation(); finish(b.id); } }, b.text));
      const descEl = h('p', {});
      const findBox = h('div');
      const prevEl = h('div', { class: 'prev' });
      const prevLbl = makePreview ? h('div', { class: 'lbl' }, t('dlg.preview')) : null;
      const manBox = h('div', { class: 'grp man-grp' });
      const excBox = h('div', { class: 'grp exc-grp' });
      const saveRow = h('label', { class: 'rem', style: 'display:none' }, saveCb, ' ' + t('dlg.saveManual'));
      const exclRow = h('label', { class: 'rem', style: 'display:none' }, exclCb, ' ' + t('dlg.saveExcl'));

      // --- исходный текст с токенами ---
      const MAXSRC = 6000;
      const srcText = source != null ? source.slice(0, MAXSRC) : null;
      const srcBox = srcText != null ? h('div', { class: 'src', title: t('dlg.srcTitle') }) : null;
      const selBar = h('div', { class: 'selbar' });
      let toks = [], selA = -1, selB = -1, dragging = false, pressInSel = false, moved = false, clickTimer = null;
      if (srcBox) {
        const re = /[\p{L}\p{N}_]+|\s+|[^\s\p{L}\p{N}_]/gu;
        let m;
        while ((m = re.exec(srcText))) {
          const sp = document.createElement('span');
          sp.textContent = m[0];
          const t = { s: m.index, e: m.index + m[0].length, el: sp, ws: /^\s+$/.test(m[0]) };
          sp.dataset.i = String(toks.length);
          toks.push(t);
          srcBox.append(sp);
        }
        if (source.length > MAXSRC) srcBox.append(h('span', { class: 'muted' }, t('dlg.truncated', { n: MAXSRC })));
        const idxOf = (e) => { const t = e.target.closest && e.target.closest('span[data-i]'); return t ? +t.dataset.i : -1; };
        srcBox.addEventListener('mousedown', (e) => {
          const i = idxOf(e); if (i < 0) return;
          e.preventDefault();
          const lo = Math.min(selA, selB), hi = Math.max(selA, selB);
          pressInSel = selA >= 0 && i >= lo && i <= hi && lo !== hi;
          moved = false;
          dragging = true;
          if (!pressInSel) { selA = selB = i; paint(); }
        });
        srcBox.addEventListener('mouseover', (e) => {
          if (!dragging) return;
          const i = idxOf(e); if (i < 0) return;
          if (pressInSel) { pressInSel = false; selA = selB; }
          moved = true; selB = i; paint();
        });
        // Одиночный щелчок по жёлтому — не скрывать это значение; по серому — снова скрывать.
        srcBox.addEventListener('click', (e) => {
          const i = idxOf(e); if (i < 0 || moved) return;
          const tk = toks[i];
          const hitF = cur.find(f => f.start < tk.e && f.end > tk.s && !added.some(a => f.value.toLowerCase().includes(a.toLowerCase())));
          const hitX = !hitF && findings.find(f => f.start < tk.e && f.end > tk.s && isExc(f.value));
          if (!hitF && !hitX) return;
          clearTimeout(clickTimer);
          clickTimer = setTimeout(() => { selA = selB = -1; hitF ? excludeValue(hitF.value) : restoreValue(hitX.value); }, 280);
        });
        srcBox.addEventListener('dblclick', (e) => {
          clearTimeout(clickTimer);
          e.preventDefault();
          const i = idxOf(e); if (i < 0) return;
          const lo = Math.min(selA, selB), hi = Math.max(selA, selB);
          if (!(selA >= 0 && i >= lo && i <= hi)) { selA = selB = i; }
          addSelection();
        });
      }
      function onUp() { if (dragging) { dragging = false; paint(); } }
      document.addEventListener('mouseup', onUp, true);

      function selRange() {
        if (selA < 0) return null;
        let lo = Math.min(selA, selB), hi = Math.max(selA, selB);
        while (lo <= hi && toks[lo].ws) lo++;
        while (hi >= lo && toks[hi].ws) hi--;
        if (lo > hi) return null;
        return { s: toks[lo].s, e: toks[hi].e, lo, hi };
      }
      function addSelection() {
        const r = selRange();
        if (!r) return;
        const phrase = srcText.slice(r.s, r.e).trim();
        if (!phrase) return;
        if (!added.some(x => x.toLowerCase() === phrase.toLowerCase())) added.push(phrase);
        manualTerms.add(phrase);
        selA = selB = -1;
        recompute();
      }
      function excludeValue(v) {
        if (!isExc(v)) excluded.push(v);
        recompute();
      }
      function restoreValue(v) {
        const i = excluded.findIndex(x => norm(x) === norm(v)); if (i >= 0) excluded.splice(i, 1);
        recompute();
      }
      function removeManual(phrase) {
        const i = added.indexOf(phrase); if (i >= 0) added.splice(i, 1);
        manualTerms.delete(phrase);
        recompute();
      }
      function recompute() {
        cur = P.mergeFindings(findings.filter(f => !isExc(f.value)).concat(manualFindings(source || '', added)), source || '');
        render();
      }
      function paint() {
        if (!srcBox) return;
        const lo = Math.min(selA, selB), hi = Math.max(selA, selB);
        const man = manualFindings(srcText, added);
        toks.forEach((t, i) => {
          const inMan = man.some(f => f.start < t.e && f.end > t.s);
          const inPd = !inMan && cur.some(f => f.start < t.e && f.end > t.s);
          const inEx = !inMan && !inPd && findings.some(f => f.start < t.e && f.end > t.s && isExc(f.value));
          t.el.className = (inMan ? 'man' : inPd ? 'pd' : inEx ? 'exc' : '') + (selA >= 0 && i >= lo && i <= hi ? ' sel' : '');
        });
        const r = selRange();
        selBar.textContent = '';
        if (r && !dragging) {
          selBar.append(h('span', {}, t('dlg.selected')), h('span', { class: 'chip' }, trunc(srcText.slice(r.s, r.e), 50)),
            h('button', { class: 'sm', onclick: (e) => { e.stopPropagation(); addSelection(); } }, t('dlg.hideSel')));
        } else if (srcBox) {
          selBar.append(h('span', { class: 'muted' }, t('dlg.hint')));
        }
      }
      function render() {
        descEl.textContent = describe(cur);
        findBox.replaceChildren(findingsBlock(cur.filter(f => !added.some(a => f.value.toLowerCase().includes(a.toLowerCase()))), excludeValue));
        manBox.replaceChildren();
        if (added.length) {
          manBox.append(h('b', {}, t('dlg.added', { n: added.length })));
          added.forEach(a => manBox.append(h('span', { class: 'chip chip-man', title: t('dlg.remove') }, trunc(a, 40), h('button', { class: 'x', title: t('dlg.remove'), onclick: (e) => { e.stopPropagation(); removeManual(a); } }, '✕'))));
        }
        excBox.replaceChildren();
        if (excluded.length) {
          excBox.append(h('b', {}, t('dlg.excluded', { n: excluded.length })));
          excluded.forEach(a => excBox.append(h('span', { class: 'chip chip-exc', title: a }, trunc(a, 40), h('button', { class: 'x', title: t('dlg.restore'), onclick: (e) => { e.stopPropagation(); restoreValue(a); } }, '↺'))));
        }
        saveRow.style.display = added.length ? 'flex' : 'none';
        exclRow.style.display = excluded.length ? 'flex' : 'none';
        const pv = makePreview && cur.length ? makePreview(cur) : null;
        prevEl.textContent = pv ? trunc2(pv) : '';
        prevEl.style.display = pv ? 'block' : 'none';
        if (prevLbl) prevLbl.style.display = pv ? 'block' : 'none';
        paint();
      }

      const dlg = h('div', { class: 'dlg', role: 'dialog', 'aria-modal': 'true' },
        h('h2', {}, '🛡️ ', title),
        descEl,
        findBox,
        manBox,
        excBox,
        srcBox ? h('div', { class: 'lbl' }, t('dlg.srcLabel')) : null,
        srcBox, srcBox ? selBar : null,
        prevLbl,
        prevEl,
        saveRow,
        exclRow,
        h('div', { class: 'btns' }, ...btnEls));
      const ov = h('div', { class: 'ov', onmousedown: (e) => { if (e.target === ov) finish('cancel'); } }, dlg);
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); finish('cancel'); }
        else if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault(); e.stopImmediatePropagation();
          const focused = root.activeElement;
          const idx = btnEls.indexOf(focused);
          finish(idx >= 0 ? buttons[idx].id : (buttons.find(b => b.cls === 'pri') || buttons[0]).id);
        } else if (e.key === 'Tab') {
          e.preventDefault();
          const idx = btnEls.indexOf(root.activeElement);
          const next = (idx + (e.shiftKey ? -1 : 1) + btnEls.length) % btnEls.length;
          btnEls[next].focus();
        }
      }
      document.addEventListener('keydown', onKey, true);
      render();
      root.append(ov);
      const pri = btnEls[buttons.findIndex(b => b.cls === 'pri')] || btnEls[0];
      setTimeout(() => pri.focus(), 0);
    });
  }
  // Запоминаем вручную скрытые фразы как солёные хэши SHA-256 (сам текст не сохраняется).
  function saveManualTerms(list) {
    if (!list.length) return;
    browser.storage.local.get('phraseMemory').then(({ phraseMemory }) => {
      const mem = P.memoryAdd(phraseMemory, list);
      memory = mem;
      rebuild();
      return browser.storage.local.set({ phraseMemory: mem });
    }).catch(() => {});
  }
  // Исключения: в этой вкладке — сразу; с галочкой — ещё и солёным хэшем в excludeMemory.
  function afterExcluded(choice, excluded, saveExcl) {
    if (!excluded || !excluded.length) return;
    excluded.forEach(v => approved.add(norm(v)));
    if (choice === 'cancel' || !saveExcl) return;
    browser.storage.local.get('excludeMemory').then(({ excludeMemory }) => {
      const mem = P.memoryAdd(excludeMemory, excluded);
      exclMemory = mem;
      rebuild();
      return browser.storage.local.set({ excludeMemory: mem });
    }).catch(() => {});
  }
  function trunc2(s) { return s.length > 1500 ? s.slice(0, 1500) + '\n…' : s; }

  let toastTimer = null;
  function toast(msg, action) {
    const { root } = getUI();
    root.querySelectorAll('.toast').forEach(t => t.remove());
    const el = h('div', { class: 'toast', role: 'status' }, h('span', {}, '🛡️ ' + msg));
    if (action) el.append(h('button', { onclick: () => { el.remove(); action.fn(); } }, action.text));
    el.append(h('button', { onclick: () => el.remove(), title: t('btn.close') }, '✕'));
    root.append(el);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), action ? 8000 : 4500);
  }

  function countText(findings) {
    return I ? I.plural(findings.length) : String(findings.length);
  }

  // ---------- вставка ----------
  window.addEventListener('paste', onPaste, true);
  function onPaste(e) {
    if (!active() || settings.pasteMode === 'off') return;
    const el = getEditable(e.target);
    if (!el) return;
    const text = e.clipboardData && e.clipboardData.getData('text/plain');
    if (!text) return;
    const findings = findPD(text);
    if (!findings.length) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    const saved = saveSelection(el);
    const masked = masker.mask(text, findings, mode());

    if (settings.pasteMode === 'block') {
      toast(t('toast.blocked', { n: countText(findings) }), {
        text: t('btn.pasteMask'), fn: () => { restoreSelection(el, saved); insertText(el, masked); totalMasked += findings.length; report(); },
      });
      return;
    }
    if (settings.pasteMode === 'mask') {
      restoreSelection(el, saved);
      insertText(el, masked);
      totalMasked += findings.length;
      report();
      toast(t('toast.masked', { n: countText(findings) }));
      return;
    }
    showDialog({
      title: t('dlg.pasteTitle'),
      describe: f => t('dlg.pasteDesc', { n: countText(f), mode: modeText() }),
      findings,
      source: text,
      makePreview: f => masker.mask(text, f, mode()),
      buttons: [
        { id: 'cancel', text: t('btn.cancel') },
        { id: 'raw', text: t('btn.pasteRaw'), cls: 'warn' },
        { id: 'mask', text: t('btn.pasteMask'), cls: 'pri' },
      ],
    }).then(({ id: choice, findings: fin, manual, saveManual, excluded, saveExcl }) => {
      afterExcluded(choice, excluded, saveExcl);
      afterManual(choice, manual, saveManual);
      if (choice === 'cancel') { restoreSelection(el, saved); return; }
      restoreSelection(el, saved);
      if (choice === 'mask') { insertText(el, masker.mask(text, fin, mode())); totalMasked += fin.length; report(); }
      else {
        approve(fin);
        insertText(el, text);
      }
      scheduleBadge(el);
    });
  }

  // Добавленное вручную: при «как есть»/«отмене» забываем, при маскировке — можно сохранить в «Свои слова».
  function afterManual(choice, manual, saveManual) {
    if (!manual || !manual.length) return;
    if (choice !== 'mask') { manual.forEach(m => manualTerms.delete(m)); return; }
    if (saveManual) saveManualTerms(manual);
  }

  // ---------- проверка перед отправкой ----------
  const SEND_RE = /send|submit|отправ|yubor|jo.nat|послать/i;
  function pendingFindings(el) { return findPD(getText(el)); }

  // Повторить отправку после «Отправить как есть»: синтетический Enter, затем кнопка «Отправить» рядом.
  function resendEnter(el) {
    el.focus();
    const ev = new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true });
    el.dispatchEvent(ev);
    if (ev.defaultPrevented) return;
    const btn = findSendButton(el);
    if (btn) { btn.click(); return; }
    toast(t('toast.pressEnter'));
  }
  function findSendButton(el) {
    let node = el;
    for (let i = 0; i < 8 && node; i++, node = node.parentElement) {
      const btns = node.querySelectorAll ? node.querySelectorAll('button, [role="button"], input[type="submit"]') : [];
      for (const b of btns) {
        const label = [b.getAttribute('aria-label'), b.getAttribute('title'), b.getAttribute('data-testid'), b.getAttribute('type') === 'submit' ? 'submit' : ''].join(' ');
        if (SEND_RE.test(label) && !b.disabled) return b;
      }
    }
    return null;
  }

  function guardSend(el, e, resend) {
    if (dialogOpen) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    const findings = pendingFindings(el);
    if (!findings.length) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const srcText = getText(el);
    showDialog({
      title: t('dlg.sendTitle'),
      describe: f => t('dlg.sendDesc', { n: countText(f), mode: modeText() }),
      findings,
      source: srcText,
      makePreview: f => masker.mask(srcText, f, mode()),
      buttons: [
        { id: 'cancel', text: t('btn.back') },
        { id: 'raw', text: t('btn.sendRaw'), cls: 'warn' },
        { id: 'mask', text: t('btn.mask'), cls: 'pri' },
      ],
    }).then(({ id: choice, findings: fin, manual, saveManual, excluded, saveExcl }) => {
      afterExcluded(choice, excluded, saveExcl);
      afterManual(choice, manual, saveManual);
      if (choice === 'cancel') { el.focus(); return; }
      if (choice === 'mask') {
        maskInPlace(el, fin);
        totalMasked += fin.length;
        report();
        scheduleBadge(el);
        toast(t('toast.maskedField'));
        return;
      }
      approve(fin);
      hideBadge();
      el.focus();
      setTimeout(() => (resend ? resend() : resendEnter(el)), 30);
    });
  }

  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.shiftKey || e.altKey || e.isComposing || !e.isTrusted) return;
    if (!sendCheckActive()) return;
    const el = getEditable(e.target);
    if (!el) return;
    // В обычной многострочной textarea Enter — перевод строки, кроме сайтов-чатов.
    if (el.tagName === 'TEXTAREA' && !e.ctrlKey && !e.metaKey && !hostMatches(settings.aiSites)) return;
    guardSend(el, e, null);
  }, true);

  window.addEventListener('click', (e) => {
    if (!e.isTrusted || !sendCheckActive()) return;
    const btn = e.target && e.target.closest && e.target.closest('button, [role="button"], input[type="submit"]');
    if (!btn) return;
    const label = [btn.getAttribute('aria-label'), btn.getAttribute('title'), btn.getAttribute('data-testid'), btn.getAttribute('type') === 'submit' ? 'submit' : '', btn.value, (btn.textContent || '').slice(0, 40)].join(' ');
    if (!SEND_RE.test(label)) return;
    let el = lastEditable;
    const form = btn.closest('form');
    if (form) {
      const inForm = Array.from(form.querySelectorAll('textarea, input, [contenteditable]')).map(getEditable).filter(Boolean);
      const withText = inForm.find(x => getText(x).trim());
      if (withText) el = withText;
    }
    if (!el || !el.isConnected || !getText(el).trim()) return;
    guardSend(el, e, () => btn.click());
  }, true);

  // ---------- значок у поля ----------
  let badgeEl = null, badgeTimer = null, badgeFor = null;
  function hideBadge() { if (badgeEl) { badgeEl.remove(); badgeEl = null; badgeFor = null; } }
  function scheduleBadge(el) {
    clearTimeout(badgeTimer);
    badgeTimer = setTimeout(() => updateBadge(el), 400);
  }
  function updateBadge(el) {
    if (!settings.showBadge || !active() || !el || !el.isConnected) { hideBadge(); return; }
    const text = getText(el);
    if (text.length > 200000) { hideBadge(); return; }
    // Зелёный щит — находок нет (щелчок позволяет скрыть слова вручную), оранжевый с числом — есть находки.
    if (!text.trim()) { hideBadge(); return; }
    const findings = findPD(text);
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) { hideBadge(); return; }
    const { root } = getUI();
    if (!badgeEl) {
      badgeEl = h('button', { class: 'badge' });
      badgeEl.addEventListener('mousedown', (ev) => ev.preventDefault());
      badgeEl.addEventListener('click', () => onBadgeClick());
      root.append(badgeEl);
    }
    badgeFor = el;
    badgeEl.textContent = findings.length ? `🛡️ ${findings.length}` : '🛡️';
    badgeEl.classList.toggle('ok', !findings.length);
    badgeEl.title = t(findings.length ? 'badge.title' : 'badge.titleOk');
    const top = Math.max(4, Math.min(window.innerHeight - 28, r.top - 12));
    const left = Math.max(4, Math.min(window.innerWidth - 60, r.right - 52));
    badgeEl.style.top = top + 'px';
    badgeEl.style.left = left + 'px';
  }
  function onBadgeClick() {
    const el = badgeFor;
    if (!el) return;
    const srcText = getText(el);
    if (!srcText.trim()) { hideBadge(); return; }
    const findings = findPD(srcText);
    showDialog({
      title: t(findings.length ? 'dlg.badgeTitle' : 'dlg.badgeTitleOk'),
      describe: f => (f.length ? t('dlg.badgeDesc', { n: countText(f), mode: modeText() }) : t('dlg.badgeNone')),
      findings,
      source: srcText,
      makePreview: f => masker.mask(srcText, f, mode()),
      buttons: [
        { id: 'cancel', text: t('btn.close') },
        findings.length ? { id: 'raw', text: t('btn.keep'), cls: 'warn' } : null,
        { id: 'mask', text: t('btn.maskField'), cls: 'pri' },
      ],
    }).then(({ id: c, findings: fin, manual, saveManual, excluded, saveExcl }) => {
      afterExcluded(c, excluded, saveExcl);
      afterManual(c, manual, saveManual);
      if (c === 'mask') { maskInPlace(el, fin); totalMasked += fin.length; report(); }
      else if (c === 'raw') { approve(fin); hideBadge(); el.focus(); }
      else el.focus();
      scheduleBadge(el);
    });
  }

  document.addEventListener('focusin', (e) => {
    const el = getEditable(e.target);
    if (el) { lastEditable = el; scheduleBadge(el); }
  }, true);
  document.addEventListener('input', (e) => {
    const el = getEditable(e.target);
    if (el) { lastEditable = el; scheduleBadge(el); }
  }, true);
  document.addEventListener('focusout', (e) => {
    const el = getEditable(e.target);
    setTimeout(() => {
      if (!badgeEl || badgeFor !== el || dialogOpen) return;
      const a = document.activeElement;
      if (badgeEl.classList.contains('ok') && !(a && getEditable(a) === el)) hideBadge();
    }, 150);
  }, true);
  window.addEventListener('scroll', () => { if (badgeFor) scheduleBadge(badgeFor); }, true);
  window.addEventListener('resize', () => { if (badgeFor) scheduleBadge(badgeFor); });
})();
