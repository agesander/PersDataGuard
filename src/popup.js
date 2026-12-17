'use strict';
const $ = id => document.getElementById(id);
const I = globalThis.PDI18n;
const t = (k, v) => I.t(k, v);
let tab = null, host = '', entries = [], settings = null;

function hostMatches(list, h) {
  return (list || []).some(d => { d = String(d).toLowerCase().trim().replace(/^\*\./, ''); return d && (h === d || h.endsWith('.' + d)); });
}
async function save() { await browser.storage.local.set({ settings }); }

function renderMap() {
  const tb = $('map');
  tb.textContent = '';
  $('cnt').textContent = entries.length ? `(${entries.length})` : '';
  if (!entries.length) {
    const tr = document.createElement('tr'); const td = document.createElement('td');
    td.className = 'muted'; td.textContent = t('pop.mapEmpty'); tr.append(td); tb.append(tr); return;
  }
  for (const e of entries) {
    const tr = document.createElement('tr');
    const a = document.createElement('td'); a.className = 'mono'; a.textContent = e.tag;
    const b = document.createElement('td'); b.textContent = e.value;
    tr.append(a, b); tb.append(tr);
  }
}

async function init() {
  settings = PDGuard.mergeSettings((await browser.storage.local.get('settings')).settings);
  const ls = $('uiLang');
  ls.append(Object.assign(document.createElement('option'), { value: 'auto', textContent: '' }));
  ls.options[0].dataset.i18n = 'lang.auto';
  for (const l of I.LANGS) ls.append(Object.assign(document.createElement('option'), { value: l, textContent: I.LANG_NAMES[l] }));
  ls.value = settings.uiLang || 'auto';
  I.setLang(settings.uiLang);
  I.apply(document);
  [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  try { host = new URL(tab.url).hostname.toLowerCase(); } catch (e) { host = ''; }
  $('host').textContent = host || '—';
  $('gEnabled').checked = settings.enabled;
  $('siteEnabled').checked = PDGuard.siteProtected(settings, host);
  $('siteEnabled').disabled = !host;
  $('pasteMode').value = settings.pasteMode;
  $('replaceMode').value = settings.replaceMode;
  const r = await browser.runtime.sendMessage({ type: 'pdg:getMap', tabId: tab.id }).catch(() => null);
  entries = (r && r.entries) || [];
  renderMap();
}

$('uiLang').onchange = async (e) => { settings.uiLang = e.target.value; I.setLang(settings.uiLang); I.apply(document); renderMap(); await save(); };
$('gEnabled').onchange = async (e) => { settings.enabled = e.target.checked; await save(); };
$('siteEnabled').onchange = async (e) => {
  // Галочка добавляет сайт в «Защищаемые сайты» или убирает его оттуда.
  const same = d => { d = String(d).toLowerCase().trim().replace(/^\*\./, ''); return host === d || host.endsWith('.' + d); };
  settings.disabledSites = (settings.disabledSites || []).filter(d => !same(d));
  if (e.target.checked) {
    if (!hostMatches(settings.aiSites, host)) settings.aiSites = (settings.aiSites || []).concat(host);
  } else {
    settings.aiSites = (settings.aiSites || []).filter(d => String(d).toLowerCase().trim() !== host);
    if (hostMatches(settings.aiSites, host)) settings.disabledSites.push(host);   // сайт входит в список через родительский домен
  }
  await save();
};
$('pasteMode').onchange = async (e) => { settings.pasteMode = e.target.value; await save(); };
$('replaceMode').onchange = async (e) => { settings.replaceMode = e.target.value; await save(); };
$('opts').onclick = () => { browser.runtime.openOptionsPage(); window.close(); };
$('copyMap').onclick = async () => {
  await navigator.clipboard.writeText(entries.map(e => `${e.tag}\t${e.value}`).join('\n'));
  $('copyMap').textContent = t('pop.copied');
};
$('clearMap').onclick = async () => {
  await browser.runtime.sendMessage({ type: 'pdg:clearMap', tabId: tab.id });
  await browser.tabs.sendMessage(tab.id, { type: 'pdg:clearMap' }, { frameId: 0 }).catch(() => {});
  entries = []; renderMap();
};
$('unmask').onclick = async () => {
  const out = PDGuard.unmaskWith(entries, $('answer').value);
  $('answer').value = out;
  await navigator.clipboard.writeText(out);
  $('unmask').textContent = t('pop.unmaskDone');
};
init();
