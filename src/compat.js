/* Совместимость: в Chrome/Edge/Яндекс Браузере API расширений называется chrome.*, в Firefox — browser.*.
 * В Manifest V3 chrome.* возвращает промисы, поэтому достаточно псевдонима. */
(function (g) {
  if (typeof g.browser === 'undefined' && typeof g.chrome !== 'undefined') g.browser = g.chrome;
})(typeof globalThis !== 'undefined' ? globalThis : this);
