'use strict';
const $ = id => document.getElementById(id);
const P = globalThis.PDGuard;
const I = globalThis.PDI18n;
const t = (k, v) => I.t(k, v);
const ALL = { origins: ['<all_urls>'] };
const LIST_IDS = ['projects', 'orgs', 'servers', 'domains', 'custom'];
const lines = v => v.split('\n').map(x => x.trim()).filter(Boolean);
const el = (tag, attrs, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) if (k === 'class') e.className = v; else e.setAttribute(k, v);
  for (const k of kids) if (k != null) e.append(k);
  return e;
};

// ---------- язык ----------
function buildLang() {
  const s = $('uiLang');
  s.append(el('option', { value: 'auto', 'data-i18n': 'lang.auto' }));
  for (const l of I.LANGS) s.append(el('option', { value: l }, I.LANG_NAMES[l]));
}
function applyLang(pref) {
  I.setLang(pref);
  I.apply(document);
  document.title = 'PersData Guard — ' + t('pop.settings').replace(/^\W+/, '');
  for (const c of P.CATEGORIES) { const n = $('catname_' + c.id); if (n) n.textContent = t('cat.' + c.id); }
  for (const r of P.REGIONS) for (const c of r.cats) { const n = $(`rname_${r.id}_${c}`); if (n) n.textContent = regLabel(r.id, c); }
  updateTabMarks();
  refreshMemCounts();
  runTest();
}

// Подпись категории на вкладке страны (например, в Russian (RU) — «ИНН» без узбекского «СТИР»).
function regLabel(reg, cat) { const k = `rl.${reg}.${cat}`; const v = t(k); return v === k ? t('cat.' + cat) : v; }

// ---------- вкладки ----------
function buildTabs() {
  const tabs = $('tabs');
  for (const r of P.REGIONS) tabs.append(el('button', { 'data-tab': r.id }, r.label, el('span', { class: 'off', id: 'off_' + r.id })));
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]'); if (!b) return;
    showTab(b.dataset.tab);
  });
  const panes = $('regionPanes');
  for (const r of P.REGIONS) {
    const grid = el('div', { class: 'rgrid' });
    for (const c of r.cats) {
      grid.append(el('label', {}, el('input', { type: 'checkbox', id: `r_${r.id}_${c}` }),
        el('span', {}, el('b', { id: `rname_${r.id}_${c}` }), ' ', el('span', { class: 'ex' }, t(`rx.${r.id}.${c}`)))));
    }
    panes.append(el('section', { class: 'pane', id: 'pane-' + r.id },
      el('div', { class: 'card' },
        el('h2', {}, r.label),
        el('div', { class: 'muted', 'data-i18n': 'reg.' + r.id }),
        el('div', { class: 'row', style: 'margin-top:10px' }, el('label', {}, el('input', { type: 'checkbox', id: `ren_${r.id}` }), ' ', el('b', { 'data-i18n': 'opt.regEnable' }))),
        el('div', { class: 'muted', style: 'margin-top:8px', 'data-i18n': 'opt.regNote' }),
        grid)));
    $(`ren_${r.id}`).addEventListener('change', () => { syncRegionPane(r.id); updateTabMarks(); runTest(); });
    grid.addEventListener('change', runTest);
  }
}
function showTab(id) {
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === id));
  document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.id === 'pane-' + id));
}
function syncRegionPane(id) {
  const on = $(`ren_${id}`).checked;
  document.querySelectorAll(`#pane-${id} .rgrid input`).forEach(i => { i.disabled = !on; });
}
function updateTabMarks() {
  for (const r of P.REGIONS) { const m = $('off_' + r.id); if (m) m.textContent = $(`ren_${r.id}`).checked ? '' : '○'; }
}

function buildCats() {
  const box = $('cats');
  for (const c of P.CATEGORIES) {
    box.append(el('label', {}, el('input', { type: 'checkbox', id: 'cat_' + c.id }), ' ', el('span', { id: 'catname_' + c.id }), ' ',
      el('span', { class: 'muted mono' }, `[${c.tag}_n]`)));
  }
}

function fill(s) {
  $('uiLang').value = s.uiLang || 'auto';
  $('enabled').checked = s.enabled;
  $('pasteMode').value = s.pasteMode;
  $('replaceMode').value = s.replaceMode;
  $('sendCheck').value = s.sendCheck;
  $('showBadge').checked = s.showBadge;
  $('aiSites').value = s.aiSites.join('\n');
  $('disabledSites').value = s.disabledSites.join('\n');
  for (const c of P.CATEGORIES) $('cat_' + c.id).checked = s.categories[c.id] !== false;
  $('allDates').checked = !!s.allDates;
  for (const id of LIST_IDS) $('l_' + id).value = (s.lists[id] || []).join('\n');
  $('customRegex').value = s.customRegex.join('\n');
  $('allowlist').value = s.allowlist.join('\n');
  $('serverKeywords').value = s.serverKeywords.join(', ');
  $('internalTlds').value = s.internalTlds.join(', ');
  $('detectAllDomains').checked = s.detectAllDomains;
  $('domainAllowlist').value = s.domainAllowlist.join('\n');
  for (const r of P.REGIONS) {
    const rs = s.regions[r.id];
    $(`ren_${r.id}`).checked = rs.enabled;
    for (const c of r.cats) $(`r_${r.id}_${c}`).checked = rs.cats[c] !== false;
    syncRegionPane(r.id);
  }
  updateTabMarks();
}

function collect() {
  const s = P.mergeSettings({});
  s.uiLang = $('uiLang').value;
  s.enabled = $('enabled').checked;
  s.pasteMode = $('pasteMode').value;
  s.replaceMode = $('replaceMode').value;
  s.sendCheck = $('sendCheck').value;
  s.showBadge = $('showBadge').checked;
  s.aiSites = lines($('aiSites').value);
  s.disabledSites = lines($('disabledSites').value);
  for (const c of P.CATEGORIES) s.categories[c.id] = $('cat_' + c.id).checked;
  s.allDates = $('allDates').checked;
  for (const id of LIST_IDS) s.lists[id] = lines($('l_' + id).value);
  s.customRegex = lines($('customRegex').value);
  s.allowlist = lines($('allowlist').value);
  s.serverKeywords = $('serverKeywords').value.split(/[,\s]+/).map(x => x.trim()).filter(Boolean);
  s.internalTlds = $('internalTlds').value.split(/[,\s]+/).map(x => x.trim().replace(/^\./, '')).filter(Boolean);
  s.detectAllDomains = $('detectAllDomains').checked;
  s.domainAllowlist = lines($('domainAllowlist').value);
  for (const r of P.REGIONS) {
    s.regions[r.id] = { enabled: $(`ren_${r.id}`).checked, cats: Object.fromEntries(r.cats.map(c => [c, $(`r_${r.id}_${c}`).checked])) };
  }
  return s;
}

function status(msg) { $('status').textContent = msg; setTimeout(() => { if ($('status').textContent === msg) $('status').textContent = ''; }, 3000); }

// ---------- хэши: запомненные фразы и исключения (одинаковые карточки) ----------
const MEMS = {
  phraseMemory: { file: 'persdata-guard-hashes.json', type: 'persdata-guard-phrase-hashes', data: P.emptyMemory() },
  excludeMemory: { file: 'persdata-guard-exclusions.json', type: 'persdata-guard-exclusion-hashes', data: P.emptyMemory() },
};
function buildMemCard(key) {
  const card = $('memCard-' + key);
  const q = id => card.querySelector('.' + id);
  card.append(
    el('div', { class: 'row' }, el('span', { 'data-i18n': 'opt.memCount' }), el('span', { class: 'cnt' }, '0')),
    el('div', { class: 'row' }, el('button', { class: 'mExp', 'data-i18n': 'opt.memExport' }), el('button', { class: 'mImp', type: 'button', 'data-i18n': 'opt.memImport' }),
      el('input', { type: 'file', class: 'mFile', accept: '.json,application/json', hidden: '' }), el('button', { class: 'mClr', 'data-i18n': 'opt.memClear' }), el('span', { class: 'muted mSt' })),
    el('div', { class: 'field' }, el('label', { 'data-i18n': 'opt.memAddLabel' }), el('textarea', { class: 'mAdd', style: 'height:60px' }),
      el('div', { class: 'row' }, el('button', { class: 'mAddBtn', 'data-i18n': 'opt.memAddBtn' }))));
  const m = MEMS[key];
  const save = async (mem, msg) => {
    m.data = mem;
    await browser.storage.local.set({ [key]: mem });
    q('cnt').textContent = String(P.memoryCount(mem));
    q('mSt').textContent = msg || '';
    runTest();
  };
  q('mExp').onclick = () => {
    const blob = new Blob([JSON.stringify({ type: m.type, ...m.data }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = m.file; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  q('mImp').onclick = () => q('mFile').click();
  q('mFile').onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const before = P.memoryCount(m.data);
      const mem = P.memoryMerge(JSON.parse(JSON.stringify(m.data)), data);
      await save(mem, t('opt.memImported', { n: P.memoryCount(mem) - before }));
    } catch (err) { q('mSt').textContent = t('opt.readErr') + err.message; }
    e.target.value = '';
  };
  let armed = false;
  q('mClr').onclick = async () => {
    if (!armed) { armed = true; q('mClr').textContent = t('opt.memClearConfirm'); setTimeout(() => { armed = false; q('mClr').textContent = t('opt.memClear'); }, 4000); return; }
    armed = false; q('mClr').textContent = t('opt.memClear');
    await save(P.emptyMemory(), t('opt.memCleared'));
  };
  q('mAddBtn').onclick = async () => {
    const items = lines(q('mAdd').value);
    if (!items.length) return;
    const before = P.memoryCount(m.data);
    const mem = P.memoryAdd(JSON.parse(JSON.stringify(m.data)), items);
    q('mAdd').value = '';
    await save(mem, t('opt.memAdded', { n: P.memoryCount(mem) - before }));
  };
}
async function loadMems() {
  const r = await browser.storage.local.get(Object.keys(MEMS));
  for (const k of Object.keys(MEMS)) MEMS[k].data = r[k] || P.emptyMemory();
  refreshMemCounts();
}
function refreshMemCounts() {
  for (const k of Object.keys(MEMS)) { const c = document.querySelector(`#memCard-${k} .cnt`); if (c) c.textContent = String(P.memoryCount(MEMS[k].data)); }
}

function runTest() {
  const det = P.createDetector(collect(), MEMS.phraseMemory.data, MEMS.excludeMemory.data);
  $('errs').textContent = det.regexErrors.length ? t('opt.regexErr') + det.regexErrors.join('; ') : '';
  const text = $('tIn').value;
  const f = det.detect(text);
  const out = $('tOut');
  out.textContent = '';
  let pos = 0;
  for (const x of f) {
    out.append(text.slice(pos, x.start));
    out.append(el('mark', { title: t('cat.' + x.cat) }, text.slice(x.start, x.end)), el('sup', { class: 'muted' }, P.CAT[x.cat].tag));
    pos = x.end;
  }
  out.append(text.slice(pos));
  const pre = el('div', { style: 'margin-top:10px;border-top:1px dashed var(--bd);padding-top:8px' }, P.createMasker().mask(text, f, $('replaceMode').value));
  out.append(pre);
  $('tCount').textContent = t('opt.found', { n: f.length });
}

async function checkPerm() {
  const has = await browser.permissions.contains(ALL);
  $('perm').style.display = has ? 'none' : 'block';
}

async function init() {
  buildLang();
  buildCats();
  buildTabs();
  buildMemCard('phraseMemory');
  buildMemCard('excludeMemory');
  const { settings } = await browser.storage.local.get('settings');
  const s = P.mergeSettings(settings);
  fill(s);
  await loadMems();
  applyLang(s.uiLang);
  checkPerm();
}

// Язык применяется и сохраняется сразу (остальные настройки — по кнопке «Сохранить»).
$('uiLang').addEventListener('change', async () => {
  const v = $('uiLang').value;
  applyLang(v);
  const { settings } = await browser.storage.local.get('settings');
  const st = P.mergeSettings(settings); st.uiLang = v;
  await browser.storage.local.set({ settings: st });
});
$('grant').onclick = async () => { await browser.permissions.request(ALL); checkPerm(); };
$('save').onclick = async () => {
  await browser.storage.local.set({ settings: collect() });
  runTest();
  status(t('opt.saved'));
};
$('test').onclick = runTest;
['replaceMode', 'allDates', 'cats'].forEach(id => $(id).addEventListener('change', runTest));
$('reset').onclick = () => { fill(P.mergeSettings({ uiLang: $('uiLang').value })); runTest(); status(t('opt.resetDone')); };
$('export').onclick = () => {
  const blob = new Blob([JSON.stringify(collect(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'persdata-guard-settings.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$('importBtn').onclick = () => $('importFile').click();
$('importFile').onchange = async (e) => {
  const file = e.target.files[0]; if (!file) return;
  try { const s = P.mergeSettings(JSON.parse(await file.text())); fill(s); applyLang(s.uiLang); status(t('opt.imported')); }
  catch (err) { status(t('opt.readErr') + err.message); }
  e.target.value = '';
};
browser.storage.onChanged.addListener((ch, area) => {
  if (area !== 'local') return;
  if (ch.phraseMemory || ch.excludeMemory) loadMems().then(runTest);
});
init();
