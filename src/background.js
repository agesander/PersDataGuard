/* PersData Guard — фоновый скрипт: таблица замен по вкладкам, счётчик на иконке, первичная настройка. */
'use strict';
// В Chrome/Edge/Яндексе (Manifest V3) фон — service worker: подгружаем общие модули сами.
if (typeof importScripts === 'function' && typeof PDGuard === 'undefined') importScripts('compat.js', 'detectors.js');
const action = browser.action || browser.browserAction;

const ALL = { origins: ['<all_urls>'] };
const key = tabId => 'map:' + tabId;

browser.runtime.onInstalled.addListener(async (details) => {
  const { settings } = await browser.storage.local.get('settings');
  if (!settings) await browser.storage.local.set({ settings: PDGuard.mergeSettings({}) });
  const has = await browser.permissions.contains(ALL);
  if (!has || details.reason === 'install') browser.runtime.openOptionsPage();
});

function handleMessage(msg, sender) {
  if (!msg || !msg.type) return undefined;
  const tabId = sender.tab && sender.tab.id;
  if (msg.type === 'pdg:loadMap' && tabId != null) {
    return browser.storage.session.get(key(tabId)).then(r => r[key(tabId)] || { entries: [] });
  }
  if (msg.type === 'pdg:saveMap' && tabId != null && sender.frameId === 0) {
    const data = { entries: msg.entries || [], count: msg.count || 0 };
    action.setBadgeBackgroundColor({ color: '#16a34a', tabId }).catch(() => {});
    action.setBadgeText({ text: data.count ? String(data.count) : '', tabId }).catch(() => {});
    return browser.storage.session.set({ [key(tabId)]: data }).then(() => true);
  }
  if (msg.type === 'pdg:getMap') {
    return browser.storage.session.get(key(msg.tabId)).then(r => r[key(msg.tabId)] || { entries: [] });
  }
  if (msg.type === 'pdg:clearMap') {
    action.setBadgeText({ text: '', tabId: msg.tabId }).catch(() => {});
    return browser.storage.session.remove(key(msg.tabId)).then(() => true);
  }
  return undefined;
}
// sendResponse + return true работает и в Firefox, и в Chromium (там listener не может вернуть промис).
browser.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  const r = handleMessage(msg, sender);
  if (r && typeof r.then === 'function') { r.then(sendResponse, () => sendResponse(undefined)); return true; }
  return false;
});

browser.tabs.onRemoved.addListener(tabId => { browser.storage.session.remove(key(tabId)).catch(() => {}); });

// ---------- серая иконка, когда защита выключена (везде или на сайте вкладки) ----------
const ICON_ON = { 16: 'icons/icon-16.png', 32: 'icons/icon-32.png', 48: 'icons/icon-48.png' };
const ICON_OFF = { 16: 'icons/icon-off-16.png', 32: 'icons/icon-off-32.png', 48: 'icons/icon-off-48.png' };
function siteOff(s, url) {
  let h = '';
  try { h = new URL(url).hostname.toLowerCase(); } catch (e) { return false; }
  return !!h && (s.disabledSites || []).some(d => {
    d = String(d).toLowerCase().trim().replace(/^\*\./, '');
    return d && (h === d || h.endsWith('.' + d));
  });
}
async function settingsNow() { return PDGuard.mergeSettings((await browser.storage.local.get('settings')).settings); }
function paintTab(s, tab) {
  if (!tab || tab.id == null || tab.id < 0) return;
  const off = !s.enabled || siteOff(s, tab.url || '');
  action.setIcon({ tabId: tab.id, path: off ? ICON_OFF : ICON_ON }).catch(() => {});
}
async function refreshIcons() {
  const s = await settingsNow();
  action.setIcon({ path: s.enabled ? ICON_ON : ICON_OFF }).catch(() => {});
  const tabs = await browser.tabs.query({}).catch(() => []);
  tabs.forEach(t => paintTab(s, t));
}
browser.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch.settings) refreshIcons(); });
browser.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (info.url || info.status === 'loading' || info.status === 'complete') settingsNow().then(s => paintTab(s, tab));
});
browser.tabs.onActivated.addListener(({ tabId }) => {
  browser.tabs.get(tabId).then(tab => settingsNow().then(s => paintTab(s, tab))).catch(() => {});
});
if (browser.runtime.onStartup) browser.runtime.onStartup.addListener(refreshIcons);
refreshIcons();
