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
