/*
 * PersData Guard — детекторы персональных и чувствительных данных.
 * Общий модуль: подключается в content script, на странице настроек и в node-тестах.
 */
(function (global) {
  'use strict';

  // Порядок = приоритет при одинаковом начале совпадения.
  const CATEGORIES = [
    { id: 'custom',   tag: 'CUSTOM',   label: 'Свои слова, шаблоны, запомненное' },
    { id: 'secret',   tag: 'SECRET',   label: 'Пароли, логины, токены, ключи' },
    { id: 'email',    tag: 'EMAIL',    label: 'Email' },
    { id: 'maplink',  tag: 'MAP',      label: 'Ссылки на карты и координаты' },
    { id: 'pinfl',    tag: 'PINFL',    label: 'ПИНФЛ (Узбекистан)' },
    { id: 'card',     tag: 'CARD',     label: 'Платёжные карты' },
    { id: 'passport', tag: 'PASSPORT', label: 'Паспорта и документы' },
    { id: 'date',     tag: 'DATE',     label: 'Даты рождения и выдачи документов' },
    { id: 'inn',      tag: 'INN',      label: 'ИНН / СТИР' },
    { id: 'snils',    tag: 'SNILS',    label: 'СНИЛС (Россия)' },
    { id: 'ssn',      tag: 'SSN',      label: 'SSN / EIN (США)' },
    { id: 'phone',    tag: 'PHONE',    label: 'Телефоны' },
    { id: 'ip',       tag: 'IP',       label: 'IP-адреса' },
    { id: 'server',   tag: 'SERVER',   label: 'Имена серверов' },
    { id: 'domain',   tag: 'DOMAIN',   label: 'Домены' },
    { id: 'org',      tag: 'ORG',      label: 'Организации' },
    { id: 'project',  tag: 'PROJECT',  label: 'Проекты' },
    { id: 'address',  tag: 'ADDRESS',  label: 'Адреса' },
    { id: 'fio',      tag: 'FIO',      label: 'ФИО' },
  ];
  // Вкладки правил по странам/языкам. cats — категории, которые настраиваются отдельно для страны.
  const REGIONS = [
    { id: 'uz_ru', label: 'Uzbekistan (RU)', cats: ['phone', 'passport', 'pinfl', 'inn', 'address', 'fio', 'date'] },
    { id: 'uz_uz', label: 'Uzbekistan (UZ)', cats: ['phone', 'passport', 'pinfl', 'inn', 'address', 'fio', 'date'] },
    { id: 'ru_ru', label: 'Russian (RU)', cats: ['phone', 'passport', 'inn', 'snils', 'address', 'fio', 'date'] },
    { id: 'us_en', label: 'USA (EN)', cats: ['phone', 'passport', 'ssn', 'address', 'fio', 'date'] },
  ];
  const CAT = Object.fromEntries(CATEGORIES.map((c, i) => [c.id, Object.assign({ prio: i }, c)]));

  const DEFAULT_SETTINGS = {
    enabled: true,
    pasteMode: 'ask',          // ask | mask | block | off
    replaceMode: 'tags',       // tags — метки [PHONE_1]; fake — вымышленные значения (abcd.com, +998 90 517-23-84 …)
    sendCheck: 'ai',           // ai | off — проверка перед отправкой (Enter / «Отправить») на защищаемых сайтах
    showBadge: true,           // значок с числом находок у поля ввода
    categories: Object.fromEntries(CATEGORIES.map(c => [c.id, true])),
    lists: { projects: [], servers: [], domains: [], orgs: [], custom: [] },
    customRegex: [],
    allowlist: [],
    serverKeywords: [
      'srv', 'server', 'serv', 'db', 'sql', 'pg', 'pgsql', 'mysql', 'mssql', 'ora', 'oracle', 'app', 'web',
      'node', 'host', 'vm', 'vps', 'dc', 'dns', 'dhcp', 'mail', 'mx', 'smtp', 'exch', 'proxy', 'gw', 'fw',
      'nas', 'san', 'stor', 'backup', 'bkp', 'bak', 'mon', 'zbx', 'zabbix', 'grafana', 'prom', 'elk', 'kibana',
      'kafka', 'redis', 'mq', 'rabbit', 'k8s', 'kube', 'master', 'worker', 'nginx', 'lb', 'haproxy', 'git',
      'gitlab', 'jenkins', 'rdp', 'term', 'esx', 'esxi', 'hv', 'vcenter', 'ldap', 'ftp', 'sftp', 'fs', 'sccm',
      'wsus', '1c', 'vpn', 'router', 'sw', 'cluster', 'ctrl', 'bastion', 'jump',
    ],
    internalTlds: ['local', 'lan', 'corp', 'internal', 'intra', 'loc', 'home', 'localdomain', 'priv'],
    detectAllDomains: true,     // любые домены с настоящей доменной зоной, кроме исключений
    domainAllowlist: [
      'google.com', 'youtube.com', 'github.com', 'gitlab.com', 'stackoverflow.com', 'wikipedia.org',
      'microsoft.com', 'apple.com', 'mozilla.org', 'python.org', 'npmjs.com', 'docker.com', 'example.com',
      'example.org', 'yandex.ru', 'mail.ru', 'gmail.com', 'claude.ai', 'anthropic.com', 'openai.com',
      'chatgpt.com', 'telegram.org', 't.me', 'w3.org', 'ubuntu.com', 'debian.org', 'kernel.org',
    ],
    aiSites: [
      'claude.ai', 'chatgpt.com', 'chat.openai.com', 'gemini.google.com', 'aistudio.google.com',
      'copilot.microsoft.com', 'chat.deepseek.com', 'perplexity.ai', 'grok.com', 'chat.mistral.ai', 'poe.com',
      'huggingface.co', 'giga.chat', 'alice.yandex.ru', 'chat.qwen.ai', 'kimi.com', 'meta.ai', 'you.com',
    ],
    disabledSites: [],
    allDates: false,           // маскировать все даты, а не только рядом с «дата рождения / выдан …»
    uiLang: 'auto',            // auto | ru | en | uz
    regions: Object.fromEntries(REGIONS.map(r => [r.id, { enabled: true, cats: Object.fromEntries(r.cats.map(c => [c, true])) }])),
  };

  // Защита работает только на сайтах из списка aiSites («Защищаемые сайты и AI-чаты») и не на disabledSites.
  function hostIn(list, h) {
    h = String(h || '').toLowerCase();
    return !!h && (list || []).some(d => {
      d = String(d).toLowerCase().trim().replace(/^\*\./, '');
      return d && (h === d || h.endsWith('.' + d));
    });
  }
  function siteProtected(s, h) { return hostIn(s.aiSites, h) && !hostIn(s.disabledSites, h); }

  function mergeSettings(s) {
    s = s || {};
    const d = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    const out = Object.assign(d, s);
    out.categories = Object.assign({}, d.categories, DEFAULT_SETTINGS.categories, s.categories || {});
    out.lists = Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_SETTINGS.lists)), s.lists || {});
    out.regions = {};
    for (const r of REGIONS) {
      const def = DEFAULT_SETTINGS.regions[r.id];
      const cur = (s.regions || {})[r.id] || {};
      out.regions[r.id] = { enabled: cur.enabled !== false, cats: Object.assign({}, def.cats, cur.cats || {}) };
    }
    if (out.sendCheck === 'all') out.sendCheck = 'ai';   // с 1.4.7 вне списка защищаемых сайтов защита выключена
    return out;
  }

  // ---------- helpers ----------
  const A = "['ʻ‘’`ʼ]";                     // апострофы (узбекская латиница)
  const UPC = 'А-ЯЁЎҚҒҲ';
  const LOC = 'а-яёўқғҳ';

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }

  function scan(text, re, cat, out, check) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(text))) {
      if (m[0].length === 0) { re.lastIndex++; continue; }
      const r = check ? check(m, text) : true;
      if (!r) continue;
      let start = m.index, end = m.index + m[0].length;
      if (typeof r === 'object') { start = r.start; end = r.end; }
      if (end > start) out.push({ cat, start, end, value: text.slice(start, end) });
    }
  }

  function groupSpan(m, idx) {
    const g = m[idx];
    if (!g) return false;
    const off = m[0].lastIndexOf(g);
    return { start: m.index + off, end: m.index + off + g.length };
  }

  function before(text, idx, n) { return text.slice(Math.max(0, idx - n), idx); }

  function luhn(d) {
    let s = 0, alt = false;
    for (let i = d.length - 1; i >= 0; i--) {
      let n = d.charCodeAt(i) - 48;
      if (alt) { n *= 2; if (n > 9) n -= 9; }
      s += n; alt = !alt;
    }
    return s % 10 === 0;
  }

  // СНИЛС: 9 цифр номера + 2 контрольные. Сумма цифр × веса 9…1; <100 — она сама, 100/101 — 00, иначе остаток от 101 (100 → 00).
  // Проверка определена для номеров больше 001-001-998.
  function snilsValid(d) {
    d = String(d).replace(/\D/g, '');
    if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
    if (+d.slice(0, 9) <= 1001998) return false;
    return snilsCtl(d.slice(0, 9)) === +d.slice(9);
  }
  function snilsCtl(n9) {
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += +n9[i] * (9 - i);
    if (sum < 100) return sum;
    if (sum === 100 || sum === 101) return 0;
    const r = sum % 101;
    return r === 100 ? 0 : r;
  }
  function innValid(d) {
    const n = d.split('').map(Number);
    const ctl = (w, len) => w.slice(0, len).reduce((s, x, i) => s + x * n[i], 0) % 11 % 10;
    if (n.length === 10) return ctl([2, 4, 10, 3, 5, 9, 4, 6, 8], 9) === n[9];
    if (n.length === 12) {
      return ctl([7, 2, 4, 10, 3, 5, 9, 4, 6, 8], 10) === n[10] &&
             ctl([3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8], 11) === n[11];
    }
    return false;
  }

  function pinflValid(d) {
    if (!/^[1-6]\d{13}$/.test(d)) return false;
    const dd = +d.slice(1, 3), mm = +d.slice(3, 5);
    return dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12;
  }

  function allSame(d) { return /^(\d)\1+$/.test(d); }

  // ---------- детекторы ----------
  const RE = {
    email: /[\p{L}\p{N}._%+\-]+@(?:[\p{L}\p{N}\-]+\.)+\p{L}{2,}/gu,

    cardGrouped: /(?<!\d)(?:\d{4}([ \-]?)\d{4}\1\d{4}\1\d{4}(?:\1\d{3})?|\d{4}[ \-]?\d{6}[ \-]?\d{5}|\d{13,19})(?!\d)/gu,

    pinfl: /(?<!\d)[1-6]\d{13}(?!\d)/gu,

    passportSpaced: /(?<!\d)\d{2} \d{2} \d{6}(?!\d)/gu,
    passportCtx: /(?<!\d)\d{2}\s?\d{2}\s?(?:№\s?)?\d{6}(?!\d)/gu,
    passportIntlCtx: /(?<!\d)\d{2}\s?(?:№\s?)?\d{7}(?!\d)/gu,
    passportUz: /(?<![\p{L}\p{N}])[A-Z]{2}\s?\d{7}(?!\p{N})/gu,
    passportKw: /(?:паспорт|пасп\.|серия|серии|passport|pasport|дул|удостоверени)/iu,

    innPlain: /(?<!\d)(?:\d{12}|\d{10})(?!\d)/gu,
    snils: /(?<![\d-])\d{3}-\d{3}-\d{3}[\s-]\d{2}(?![\d-])/g,
    snilsCtx: /(?:СНИЛС|SNILS|страховой\s+номер(?:\s+индивидуального\s+лицевого\s+счёта)?)\s*[:№#\-]?\s*(\d{3}[\s-]?\d{3}[\s-]?\d{3}[\s-]?\d{2})(?!\d)/giu,
    innCtx: /(?:ИНН|СТИР|INN|TIN|STIR)\s*[:№#\-]?\s*(\d{9,12})(?!\d)/giu,

    phoneRu: /(?<![\p{N}+])(?:\+7|8)[\s\-]?\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{2}[\s\-]?\d{2}(?!\d)/gu,
    phoneUz: /(?<![\p{N}+])\+?998[\s\-]?\(?\d{2}\)?[\s\-]?\d{3}[\s\-]?\d{2}[\s\-]?\d{2}(?!\d)/gu,
    phoneUzLocal: /(?<![\p{N}])\(?(?:20|33|50|55|61|62|65|66|67|69|70|71|72|73|74|75|76|77|78|79|88|90|91|93|94|95|97|98|99)\)?[\s\-]\d{3}[\s\-]\d{2}[\s\-]\d{2}(?!\d)/gu,
    phoneRuLocal: /(?<![\p{N}])(?:\(\d{3}\)\s?|9\d{2}[\s\-])\d{3}[\s\-]\d{2}[\s\-]\d{2}(?!\d)/gu,
    phoneIntl: /(?<![\p{L}\p{N}+])\+\d{1,3}[\s\-.]?\(?\d{1,4}\)?(?:[\s\-.]?\d{2,4}){2,4}(?!\d)/gu,
    phoneCtx: /(?:тел(?:ефон)?|моб(?:ильный)?|сот(?:овый)?|phone|tel|whatsapp|telegram|viber)\.?\s*[:№]?\s*(\+?[\d\s\-()]{7,20}\d)/giu,

    ipv4: /(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\/(?:3[0-2]|[12]?\d))?(?::\d{1,5})?(?!\d|\.\d)/gu,
    ipv6: /(?<![\p{L}\p{N}:.])[0-9a-f:]{2,39}(?:\/\d{1,3})?(?![\p{L}\p{N}:])/giu,

    url: /(?:https?:\/\/|www\.)[^\s<>"'«»]+|(?<![\p{L}\p{N}.])(?:maps\.app\.goo\.gl|goo\.gl\/maps|yandex\.[a-z]{2,3}\/maps|google\.[a-z.]{2,6}\/maps|2gis\.[a-z]{2,3})[^\s<>"'«»]*/giu,
    coords: /(?<![\d.])-?\d{1,2}\.\d{4,}\s*[,;]\s*-?\d{1,3}\.\d{4,}(?![\d])/gu,

    serverToken: /(?<![\p{L}\p{N}_.\-])[a-z][a-z0-9]*(?:[\-_.][a-z0-9]+)+(?![\p{L}\p{N}_\-])/giu,
    serverShort: /(?<![\p{L}\p{N}_.\-])[a-z]{2,}\d{1,3}(?![\p{L}\p{N}_\-])/giu,

    domainAny: /(?<![\p{L}\p{N}_.\-@\/])(?:[\p{L}\p{N}](?:[\p{L}\p{N}\-]{0,61}[\p{L}\p{N}])?\.)+(?:[a-z]{2,24}|рф|xn--[a-z0-9]+)(?![\p{L}\p{N}_\-])/giu,
  };

  const MAP_HOST = /(^|\.)(maps\.yandex\.[a-z]+|yandex\.[a-z]+|google\.[a-z.]+|maps\.google\.[a-z.]+|goo\.gl|maps\.app\.goo\.gl|2gis\.[a-z]+|go\.2gis\.com|openstreetmap\.org|osm\.org|maps\.apple\.com|wego\.here\.com|share\.here\.com|waze\.com|wikimapia\.org|bing\.com)$/i;

  function isMapUrl(u) {
    let s = u.replace(/^www\./i, 'http://www.');
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    let url;
    try { url = new URL(s); } catch (e) { return false; }
    const h = url.hostname.toLowerCase(), p = url.pathname.toLowerCase();
    if (!MAP_HOST.test(h)) return false;
    if (/^(maps\.|go\.2gis|2gis\.|openstreetmap|osm\.org|wego|share\.here|waze|wikimapia)/.test(h)) return true;
    if (h === 'maps.app.goo.gl') return true;
    if (/(^|\.)yandex\./.test(h)) return /^\/(maps|navi|web-maps)/.test(p);
    if (/(^|\.)google\./.test(h) || h === 'goo.gl') return /^\/maps/.test(p);
    if (/bing\.com$/.test(h)) return /^\/maps/.test(p);
    return false;
  }

  // --- даты рождения / выдачи документов (только рядом с ключевыми словами) ---
  const M_RU = 'январ[ья]|феврал[ья]|марта?|апрел[ья]|ма[йя]|июн[ья]|июл[ья]|августа?|сентябр[ья]|октябр[ья]|ноябр[ья]|декабр[ья]|янв|фев|мар|апр|авг|сен|сент|окт|ноя|дек';
  const M_EN = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec';
  const M_UZ = 'yanvar|fevral|mart|aprel|may|iyun|iyul|avgust|sentabr|sentyabr|oktabr|oktyabr|noyabr|dekabr|январ|феврал|март|апрел|май|июн|июл|август|сентябр|октябр|ноябр|декабр';
  const DATE_SRC = `(?:` +
    `(?<![\\d.])\\d{1,2}[./-]\\d{1,2}[./-](?:\\d{4}|\\d{2})(?![\\d.]\\d)` +
    `|(?<!\\d)\\d{4}[./-]\\d{1,2}[./-]\\d{1,2}(?!\\d)` +
    `|(?<!\\d)\\d{4}-(?:yil|йил)\\s+\\d{1,2}-(?:${M_UZ})[\\p{L}]*` +
    `|(?<!\\d)\\d{1,2}(?:-|\\s+)(?:${M_RU}|${M_EN}|${M_UZ})[\\p{L}]*\\.?,?\\s+\\d{4}(?:\\s*(?:г\\.|года|г(?![\\p{L}])|yil|й\\.))?` +
    `|(?:${M_EN})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?,?\\s+\\d{4}` +
    `|(?<![\\d./])(?:0?[1-9]|1[0-2])[./](?:19|20)\\d{2}(?![\\d./])` +
    `)`;
  const DATE_RE = new RegExp(DATE_SRC, 'iu');
  const YEAR_RE = /(?<!\d)(?:19|20)\d{2}(?!\d)(?:\s*(?:г\.|года|г(?![\p{L}])|yil|y\.))?/iu;
  const DATE_KW = {
    ru: /(?:дат[аыуе]\s+рождения|д\.\s?р\.|д\/р|родил(?:ся|ась|ись)|рождени[яе]|рожд\.|г\.\s?р\.|дат[аыуе]\s+выдачи|выдан[аоы]?(?![\p{L}])|выд\.|действител[\p{L}]*\s+до|срок\s+действия(?:\s+до)?|годен\s+до|дат[аыуе]\s+окончания)/giu,
    en: /(?:date\s+of\s+birth|birth\s*date|birthday|\bDOB\b|\bD\.O\.B\.?|\bborn\b|issued(?:\s+on)?|date\s+of\s+issue|issue\s+date|valid\s+(?:until|thru|through|to)|expir[\p{L}]*(?:\s+date)?|date\s+of\s+expiry|\bEXP\b)/giu,
    uzl: /(?:tug['ʻ‘’`ʼ]?ilgan(?:\s+sana(?:si)?)?|berilgan(?:\s+sana(?:si)?)?|amal\s+qilish\s+muddati)/giu,
    uzc: /(?:туғилган(?:\s+сана(?:си)?)?|тугилган(?:\s+сана(?:си)?)?|берилган(?:\s+сана(?:си)?)?|амал\s+қилиш\s+муддати)/giu,
  };
  const DATE_ALL_SRC = `(?:(?<!\\d)\\d{4}-\\d{2}-\\d{2}[T ]\\d{2}:\\d{2}(?::\\d{2})?(?:\\.\\d+)?(?:Z|[+-]\\d{2}:?\\d{2})?|` + DATE_SRC.slice(3, -1) +
    `|(?<![\\p{L}\\d])(?:${M_RU}|${M_EN}|${M_UZ})[\\p{L}]*\\.?\\s+(?:19|20)\\d{2}(?!\\d)(?:\\s*(?:г\\.|года|г(?![\\p{L}])|yil))?` +
    `|(?<!\\d)\\d{1,2}\\s+(?:января|февраля|марта|апреля|мая|июня|июля|августа|сентября|октября|ноября|декабря|January|February|March|April|June|July|August|September|October|November|December|yanvar|fevral|aprel|iyun|iyul|avgust|sentabr|oktabr|noyabr|dekabr)(?![\\p{L}])` +
    `)`;
  const DATE_ALL_RE = new RegExp(DATE_ALL_SRC, 'giu');
  const DATE_KW_BIRTH = /(?:дат[аыуе]\s+рождения|д\.\s?р\.|д\/р|родил(?:ся|ась|ись)|рождени[яе]|рожд\.|г\.\s?р\.|date\s+of\s+birth|birth\s*date|birthday|\bDOB\b|\bborn\b|tug['ʻ‘’`ʼ]?ilgan(?:\s+sana(?:si)?)?|туғилган(?:\s+сана(?:си)?)?|тугилган(?:\s+сана(?:си)?)?)/giu;
  const DATE_KW_DOC = /(?:дат[аыуе]\s+выдачи|выдан[аоы]?(?![\p{L}])|выд\.|issued(?:\s+on)?|date\s+of\s+issue|issue\s+date|berilgan(?:\s+sana(?:si)?)?|берилган(?:\s+сана(?:си)?)?|действител[\p{L}]*\s+до|срок\s+действия(?:\s+до)?|годен\s+до|valid\s+(?:until|thru|through|to)|expir[\p{L}]*(?:\s+date)?|date\s+of\s+expiry|amal\s+qilish\s+muddati|дат[аыуе]\s+окончания)/giu;
  const DATE_BEFORE_KW = new RegExp(`(${DATE_SRC}|(?<!\\d)(?:19|20)\\d{2})\\s*(?:г\\.\\s?р\\.|года\\s+рождения|г\\.\\s+рождения|y\\.\\s?t\\.|yilda\\s+tug)`, 'giu');
  function dateValid(v) {
    const n = v.match(/\d+/g) || [];
    if (/^\d{4}-(?:yil|йил)/i.test(v)) return true;
    if (n.length === 2 && n[1].length === 4 && !/\p{L}/u.test(v)) return +n[0] >= 1 && +n[0] <= 12; // 12/2030
    if (n.length >= 3) {
      let d, m;
      if (n[0].length === 4) { m = +n[1]; d = +n[2]; } else { d = +n[0]; m = +n[1]; }
      // допускаем и американский порядок MM/DD
      return (d >= 1 && d <= 31 && m >= 1 && m <= 12) || (m >= 1 && m <= 31 && d >= 1 && d <= 12);
    }
    const d = +n[0];
    return n.length < 2 || (d >= 1 && d <= 31);
  }
  function detectDates(text, out, langs, allDates) {
    const after = (re, allowYear) => {
      re.lastIndex = 0;
      let m;
      while ((m = re.exec(text))) {
        const from = m.index + m[0].length;
        const win = text.slice(from, from + 70).split('\n')[0];
        let d = DATE_RE.exec(win);
        if (!d && allowYear) { const y = YEAR_RE.exec(win); if (y && y.index < 25) d = y; }
        if (d && dateValid(d[0])) {
          const v = d[0].replace(/[\s,]+$/, '');
          out.push({ cat: 'date', start: from + d.index, end: from + d.index + v.length, value: v });
        }
      }
    };
    for (const l of langs) after(DATE_KW[l], true);
    if (langs.includes('ru') || langs.includes('uzl')) scan(text, DATE_BEFORE_KW, 'date', out, m => (dateValid(m[1]) ? groupSpan(m, 1) : false));
    if (allDates) scan(text, DATE_ALL_RE, 'date', out, (m) => {
      if (!dateValid(m[0])) return false;
      const v = m[0].replace(/[\s,]+$/, '');
      return { start: m.index, end: m.index + v.length };
    });
  }

  // --- США ---
  const US_STATES = 'AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC';
  const US = {
    ssn: /(?<![\d-])(?!000|666|9\d\d)\d{3}-(?!00)\d{2}-(?!0000)\d{4}(?![\d-])/g,
    ssnCtx: /(?:\bSSN\b|social\s+security(?:\s+(?:number|no\.?|#))?)\s*[:#]?\s*((?!000|666|9\d\d)\d{3}[\s-]?\d{2}[\s-]?\d{4})(?!\d)/gi,
    ein: /(?:\bEIN\b|employer\s+identification(?:\s+number)?|\bFEIN\b|\bTIN\b|tax\s+id(?:\s+(?:number|no\.?))?)\s*[:#]?\s*(\d{2}-?\d{7})(?!\d)/gi,
    phone: /(?<![\d+\w])(?:\+?1[\s.-]?)?\(?[2-9]\d{2}\)?[\s.-]\d{3}[\s.-]\d{4}(?!\d)/g,
    passport: /(?:passport(?:\s+(?:no\.?|number|#))?|\bPPT\b)\s*[:#]?\s*([A-Z]?\d{8,9})(?!\d)/gi,
    dl: /(?:driver['’]?s?\s+licen[cs]e(?:\s+(?:no\.?|number|#))?|\bDL\s*(?:#|no\.?|number)?)\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{4,15})(?![A-Z0-9])/gi,
    address: new RegExp(`(?<![\\w])\\d{1,6}\\s+(?:[NSEW]\\.?\\s+)?[A-Z0-9][a-z0-9]*(?:\\s[A-Z][a-z]+){0,3}\\s(?:Street|St|Avenue|Ave|Road|Rd|Boulevard|Blvd|Lane|Ln|Drive|Dr|Court|Ct|Place|Pl|Way|Terrace|Ter|Parkway|Pkwy|Highway|Hwy|Circle|Cir|Square|Sq)\\.?(?![a-z])(?:\\s(?:NW|NE|SW|SE|N|S|E|W)(?![\\w]))?(?:,?\\s*(?:Apt|Suite|Ste|Unit|#)\\.?\\s*[\\w-]+)?(?:,\\s*[A-Z][a-z]+(?:\\s[A-Z][a-z]+)?)?(?:,?\\s*(?:${US_STATES}))?(?:\\s+\\d{5}(?:-\\d{4})?)?`, 'g'),
    cityZip: new RegExp(`(?<![\\w])[A-Z][a-z]+(?:\\s[A-Z][a-z]+)?,\\s(?:${US_STATES})\\s\\d{5}(?:-\\d{4})?(?!\\d)`, 'g'),
    poBox: /\bP\.?\s?O\.?\s+Box\s+\d+/gi,
    title: /(?<![\w])(?:Mr|Mrs|Ms|Miss|Dr|Prof)\.?\s+[A-Z][a-z]+(?:[\s-][A-Z][a-z]+)?/g,
  };
  const EN_NAMES = new Set(('james john robert michael william david richard joseph thomas charles christopher daniel matthew anthony mark donald steven ' +
    'paul andrew joshua kenneth kevin brian george timothy ronald edward jason jeffrey ryan jacob gary nicholas eric jonathan stephen larry justin ' +
    'scott brandon benjamin samuel gregory alexander frank patrick raymond jack dennis jerry tyler aaron jose adam nathan henry douglas zachary ' +
    'peter kyle ethan walter noah jeremy christian keith roger terry gerald harold sean austin carl arthur lawrence dylan jesse jordan bryan ' +
    'billy joe bruce gabriel logan albert willie alan juan wayne elijah randy roy vincent ralph eugene russell bobby mason philip louis ' +
    'mary patricia jennifer linda elizabeth barbara susan jessica sarah karen lisa nancy betty margaret sandra ashley kimberly emily donna ' +
    'michelle carol amanda dorothy melissa deborah stephanie rebecca sharon laura cynthia kathleen amy angela shirley anna brenda pamela emma ' +
    'nicole helen samantha katherine christine debra rachel carolyn janet catherine maria heather diane ruth julie olivia joyce virginia ' +
    'victoria kelly lauren christina joan evelyn judith megan andrea cheryl hannah jacqueline martha gloria teresa ann sara madison frances ' +
    'kathryn janice jean abigail alice judy sophia grace denise amber doris marilyn danielle beverly isabella theresa diana natalie brittany ' +
    'charlotte marie kayla alexis lori').split(/\s+/));
  const EN_STOP = new Set(('The A An And Or But If Then So Of In On At To For From By With As Is Are Was Were Be This That These Those It He She ' +
    'We You They I My Your Our Their His Her Its Dear Hi Hello Thanks Thank Best Regards Monday Tuesday Wednesday Thursday Friday Saturday ' +
    'Sunday January February March April May June July August September October November December Street Avenue Road Inc LLC Ltd Corp ' +
    'Company Team Group Project Server Database Please Note Yes No Not Also Just New Old First Last Next United States America').split(' '));

  // --- секреты ---
  const SECRET_TOKENS = [
    /-----BEGIN [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY(?: BLOCK)?-----/g,
    /\bgithub_pat_[A-Za-z0-9_]{6,}/g,                          // GitHub fine-grained
    /\bgh[pousr]_[A-Za-z0-9]{20,}\b/g,                          // GitHub classic
    /\bglpat-[A-Za-z0-9_\-]{10,}/g,                            // GitLab
    /\b(?:gldt|glrt|glptt|glcbt)-[A-Za-z0-9_\-]{10,}/g,
    /\b(?:AKIA|ASIA|AGPA|AIDA|AROA|ANPA|ANVA|AIPA)[A-Z0-9]{16}\b/g, // AWS access key id
    /\bxox[abposre]-[A-Za-z0-9\-]{10,}/g,                       // Slack
    /https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9\/]+/g,
    /https:\/\/discord(?:app)?\.com\/api\/webhooks\/[\w\/\-]+/g,
    /\bsk-ant-[A-Za-z0-9_\-]{20,}/g,                            // Anthropic
    /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_\-]{20,}/g,      // OpenAI и совместимые
    /\bAIza[0-9A-Za-z_\-]{35}\b/g,                              // Google API key
    /\bya29\.[0-9A-Za-z_\-]{20,}/g,                             // Google OAuth
    /\bGOCSPX-[A-Za-z0-9_\-]{20,}/g,
    /\b(?:sk|pk|rk)_(?:live|test)_[A-Za-z0-9]{16,}/g,            // Stripe
    /\b\d{8,10}:AA[A-Za-z0-9_\-]{33}\b/g,                       // Telegram bot token
    /\beyJ[A-Za-z0-9_\-]{8,}\.eyJ[A-Za-z0-9_\-]{8,}\.[A-Za-z0-9_\-]{8,}/g, // JWT
    /\bnpm_[A-Za-z0-9]{36}\b/g,
    /\bpypi-AgEIcHlwaS5vcmc[A-Za-z0-9_\-]{20,}/g,
    /\bdckr_pat_[A-Za-z0-9_\-]{20,}/g,
    /\bhf_[A-Za-z0-9]{30,}\b/g,                                  // HuggingFace
    /\bSG\.[\w\-]{16,}\.[\w\-]{20,}/g,                          // SendGrid
    /\bdop_v1_[a-f0-9]{64}\b/g,                                  // DigitalOcean
    /\bATATT3[A-Za-z0-9_\-=]{20,}/g,                              // Atlassian
    /\bAQVN[A-Za-z0-9_\-]{30,}/g,                                 // Yandex Cloud API key
    /\by[0-3]_[A-Za-z0-9_\-]{40,}/g,                              // Yandex OAuth
    /\bt1\.[A-Za-z0-9_\-]{20,}={0,2}\.[A-Za-z0-9_\-]{40,}={0,2}/g, // Yandex IAM
    /\bshp(?:at|ss|ca|pa)_[a-fA-F0-9]{32}\b/g,                   // Shopify
    /\bkey-[0-9a-zA-Z]{32}\b/g,                                  // Mailgun
  ];
  const SECRET_KW = '(?:password|passwd|passphrase|pass|pwd|пароль|парол[ьяею]|parol|secret|client[_\\-]?secret|secret[_\\-]?key|' +
    'api[_\\-]?key|apikey|access[_\\-]?key(?:[_\\-]?id)?|private[_\\-]?key|auth[_\\-]?token|access[_\\-]?token|refresh[_\\-]?token|token|токен|' +
    'login|логин|username|user[_\\-]?name|user[_\\-\\s]?id|uid|пользователь|учётка|учетка|account|аккаунт|db[_\\-]?user|db[_\\-]?pass(?:word)?|' +
    'pgpassword|mysql_pwd|accountkey|sharedaccesskey|pin|пин(?:-?код)?)';
  // ключ: значение / KEY=value / "key": "value"
  const SECRET_KV = new RegExp(`(?<![\\p{L}\\p{N}])["']?[\\w.\\-]*?${SECRET_KW}[\\w.\\-]*["']?\\s*(?:[:=]|=>|—|–|-(?=\\s))\\s*(["'\`]?)([^\\s"'\`,;<>]{2,200})\\1`, 'giu');
  // «пароль 1231qwer» — без разделителя, только если значение похоже на пароль
  const SECRET_KW_LOOSE = /(?<![\p{L}\p{N}])(?:password|пароль|парол[ьеяю]|pass|pwd|parol)\s+(?:от\s+[\p{L}\p{N}.\-]+\s+)?([^\s"',;]{4,100})/giu;
  // учётные данные в URL: scheme://user:pass@host
  const SECRET_URL = /\b[a-z][a-z0-9+.\-]*:\/\/([^\s:\/@]+:[^\s@\/]+)@/gi;
  const BEARER = /\b(?:Bearer|Basic|Token|OAuth)\s+([A-Za-z0-9\-._~+\/]{16,}=*)/g;
  const PLACEHOLDER = /^(?:\*+|x{2,}|\.{3,}|<[^>]*>|\$\{?[\w.]+\}?|\{\{.*\}\}|%[\w]+%|null|none|nil|true|false|undefined|empty|required|optional|string|str|int|number|bool|secret|password|пароль|token|\[[A-Z]+_\d+\])$/i;

  const FILE_EXT = new Set(('js mjs cjs ts tsx jsx py pyc txt md json html htm css scss less go rs java kt class png jpg jpeg gif svg webp ico ' +
    'pdf doc docx xls xlsx ppt pptx odt exe dll so sh bash ps1 bat cmd yml yaml xml log conf cfg ini toml lock zip rar 7z tar gz tgz bz2 xz ' +
    'csv tsv sql php rb c h cpp hpp cs swift vue svelte env bak tmp old orig iso img vmdk ova deb rpm msi apk jar war mp3 mp4 avi mkv mov wav ' +
    'ttf otf woff woff2 map min sqlite db pem crt key pub cer der p12 pfx sum').split(' '));

  const GTLDS = new Set(('com net org info biz edu gov mil int io ai app dev cloud tech online site store shop xyz pro mobi ' +
    'asia tel travel group company agency digital solutions systems network services center media studio world global ' +
    'team tools software host hosting server email link click top live news blog wiki one plus life space website ' +
    'cc tv me co bank finance health academy school college university moscow tatar').split(' '));
  const CODE_WORDS = new Set(('this self window document config process module exports req res ctx obj data props state options ' +
    'settings app os sys np pd console math json user err event item el node args kwargs response request result ' +
    'cls super model models schema db session client server api router util utils lib src test tests e x y i j k').split(' '));
  // Файловые расширения, которые совпадают с 2-буквенными зонами, отфильтрованы через FILE_EXT.

  // --- ФИО ---
  const NAMES = new Set((
    'александр алексей анатолий андрей антон аркадий арсений артём артем артур богдан борис вадим валентин валерий василий ' +
    'виктор виталий владимир владислав всеволод вячеслав геннадий георгий герман глеб григорий даниил данил денис дмитрий ' +
    'евгений егор захар иван игорь илья кирилл константин лев леонид максим марк матвей михаил никита николай олег павел ' +
    'пётр петр роман руслан сергей семён семен станислав степан тимофей тимур фёдор федор филипп эдуард юрий ярослав ' +
    'александра алина алла алёна алена анастасия ангелина анна антонина валентина валерия вера вероника виктория галина ' +
    'дарья диана евгения екатерина елена елизавета жанна зинаида зоя инна ирина карина кира кристина ксения лариса лидия ' +
    'людмила маргарита марина мария милана надежда наталья наталия нина оксана олеся ольга полина раиса светлана ' +
    'снежана софия софья таисия тамара татьяна ульяна юлия яна ' +
    'алишер азамат бахтиёр бахтиер бобур ботир дилшод дилноза жасур жамшид фаррух фарход гулнора ибрагим илхом исломбек ' +
    'жавохир камола комил лазиз малика мадина мухаммад нодира одил отабек равшан рустам санжар сардор шахзод шерзод ' +
    'шахноза улугбек умид феруза хасан хусан зарина абдулла акмал анвар азиз бекзод даврон дониёр элёр элдор ислом ' +
    'жахонгир камол нилуфар наргиза севара шохрух олим ойбек темур зафар гулчехра дилфуза мохира азиза умида шахло ' +
    'алижон баходир баҳодир файзулла неъмат нигора зулфия мавлуда муниса ' +
    'alisher azamat bakhtiyor baxtiyor bobur botir dilshod dilnoza jasur jamshid farrux farrukh farhod farkhod gulnora ' +
    'ibrohim ilhom islombek javohir javokhir kamola komil laziz malika madina muhammad nodira odil otabek ravshan rustam ' +
    'sanjar sardor shahzod shakhzod sherzod shahnoza ulugbek umid feruza hasan husan zarina abdulla akmal anvar aziz ' +
    'bekzod davron doniyor elyor eldor islom jahongir kamol nilufar nargiza sevara shoxrux shohruh shokhrukh olim oybek ' +
    'temur zafar timur azizbek abdulaziz sanjarbek nigora zulfiya munisa mohira umida shahlo ' +
    'aleksandr alexander alexandr alexey aleksey andrey andrei anton dmitry dmitriy dmitrii sergey sergei ivan igor ilya ' +
    'maxim maksim mikhail nikolay nikolai oleg pavel roman ruslan vladimir viktor victor yuri yury yuriy evgeny evgeniy ' +
    'anna elena olga natalia natalya irina tatiana tatyana svetlana maria mariya ekaterina yulia julia daria darya ' +
    'anastasia ksenia kseniya marina polina sofia victoria viktoriya'
  ).split(/\s+/));

  const SURN_CYR = /(?:ов|ев|ёв|ин|ын|ова|ева|ёва|ина|ына|ову|еву|ину|овой|евой|иной|овым|евым|иным|ове|еве|ский|цкий|ская|цкая|ского|цкого|ской|цкой|енко|ян|янц|дзе|швили|ук|юк|чук|ых|их)$/;
  const SURN_LAT = /(?:ov|ev|yev|iyev|ova|eva|yeva|iyeva|in|ina|sky|skiy|skii|skaya|enko|yan|dze|shvili|uk|yuk|chuk)$/;

  function isName(w) {
    const l = w.toLowerCase().replace(/[ʻ‘’`ʼ]/g, "'");
    if (NAMES.has(l)) return true;
    if (l.length < 4) return false;
    const c = [l.slice(0, -1), l.slice(0, -2), l.slice(0, -1) + 'а', l.slice(0, -1) + 'я', l.slice(0, -2) + 'а', l.slice(0, -1) + 'й', l.slice(0, -2) + 'й', l.slice(0, -2) + 'ь'];
    return c.some(x => x.length >= 3 && NAMES.has(x));
  }
  function isSurname(w) {
    const l = w.toLowerCase();
    if (l.length < 4) return false;
    return SURN_CYR.test(l) || SURN_LAT.test(l);
  }

  const W_C = `[${UPC}][${LOC}]+(?:-[${UPC}][${LOC}]+)?`;
  const PATR_C = `[${UPC}][${LOC}]+(?:ич(?:а|у|ем|е)?|(?:овн|евн|ичн)(?:а|ы|е|у|ой))`;
  const W_L = `[A-Z][a-z]+(?:-[A-Z][a-z]+)?`;
  const PATR_L = `[A-Z][a-z]+(?:ovich|evich|ovna|evna|ichna|ich)`;
  const W_ANY = `[A-Z${UPC}][\\p{Ll}'ʻ‘’\`ʼ]+`;
  const PATR_UZ = `(?:o${A}?g${A}?li|ugli|o${A}?gli|ўғли|угли|уғли|ўгли|qizi|қизи|кизи)`;
  const SURN_C_RE = `[${UPC}][${LOC}]+(?:ов|ев|ёв|ин|ын|ова|ева|ёва|ина|ына|ский|цкий|ская|цкая|енко|ян|дзе|швили|ук|юк)`;
  const NB = '(?<![\\p{L}])';
  const NA = '(?![\\p{L}])';

  const FIO_RE = [
    new RegExp(`${NB}${W_C}\\s+${W_C}\\s+${PATR_C}${NA}`, 'gu'),
    new RegExp(`${NB}${W_C}\\s+${PATR_C}(?:\\s+${W_C})?${NA}`, 'gu'),
    new RegExp(`${NB}(?:${W_ANY}\\s+){1,2}${W_ANY}\\s+${PATR_UZ}${NA}`, 'gu'),
    new RegExp(`${NB}${W_L}\\s+${W_L}\\s+${PATR_L}${NA}`, 'gu'),
    new RegExp(`${NB}${W_L}\\s+${PATR_L}(?:\\s+${W_L})?${NA}`, 'gu'),
    // инициалы
    new RegExp(`${NB}${W_C}\\s+[${UPC}]\\.\\s?[${UPC}]\\.`, 'gu'),
    new RegExp(`${NB}[${UPC}]\\.\\s?[${UPC}]\\.\\s?${W_C}${NA}`, 'gu'),
    new RegExp(`${NB}${SURN_C_RE}\\s+[${UPC}]\\.(?!\\s?[${UPC}]\\.)`, 'gu'),
    new RegExp(`${NB}[${UPC}]\\.\\s?${SURN_C_RE}${NA}`, 'gu'),
    new RegExp(`(?<![\\p{L}.])[A-Z]\\.\\s?[A-Z]\\.\\s?${W_L}${NA}`, 'gu'),
    new RegExp(`${NB}${W_L}\\s+[A-Z]\\.\\s?[A-Z]\\.`, 'gu'),
  ];
  // строчные «иван петрович»
  const FIO_LOWER = new RegExp(`${NB}[${LOC}]{3,}\\s+[${LOC}]+(?:ович|евич)(?:а|у|ем|е)?${NA}|${NB}[${LOC}]{3,}\\s+[${LOC}]+(?:овн|евн)(?:а|ы|е|у|ой)${NA}`, 'gu');
  const CAP_WORD = new RegExp(`[A-Z${UPC}][\\p{Ll}'ʻ‘’\`ʼ]+(?:-[A-Z${UPC}][\\p{Ll}]+)?`, 'gu');

  // Регион для каждого шаблона FIO_RE (по индексам)
  const FIO_RE_REG = [['ru_ru', 'uz_ru'], ['ru_ru', 'uz_ru'], ['uz_ru', 'uz_uz'], ['uz_uz', 'ru_ru'], ['uz_uz', 'ru_ru'],
    ['ru_ru', 'uz_ru'], ['ru_ru', 'uz_ru'], ['ru_ru', 'uz_ru'], ['ru_ru', 'uz_ru'], ['uz_uz', 'us_en'], ['uz_uz', 'us_en']];
  function detectFio(text, out, rg) {
    FIO_RE.forEach((re, i) => { if (rg(FIO_RE_REG[i])) scan(text, re, 'fio', out); });
    if (rg(['ru_ru', 'uz_ru'])) scan(text, FIO_LOWER, 'fio', out, (m) => {
      const first = m[0].split(/\s+/)[0];
      return isName(first);
    });
    const cyrOn = rg(['ru_ru', 'uz_ru']), latOn = rg(['uz_uz', 'ru_ru']), enOn = rg(['us_en']);
    if (enOn) scan(text, US.title, 'fio', out);
    // Пары «Имя Фамилия» / «Фамилия Имя» по словарю имён
    CAP_WORD.lastIndex = 0;
    const toks = [];
    let m;
    while ((m = CAP_WORD.exec(text))) toks.push({ s: m.index, e: m.index + m[0].length, w: m[0] });
    for (let i = 0; i + 1 < toks.length; i++) {
      const a = toks[i], b = toks[i + 1];
      if (!/^[ \t]{1,2}$/.test(text.slice(a.e, b.s))) continue;
      const cyr = isCyr(a.w + b.w);
      if ((cyr ? cyrOn : latOn) && ((isName(a.w) && isSurname(b.w) && !isName(b.w)) || (isSurname(a.w) && isName(b.w)))) {
        out.push({ cat: 'fio', start: a.s, end: b.e, value: text.slice(a.s, b.e) });
      } else if (enOn && !cyr && /^[A-Z][a-z]+$/.test(a.w) && /^[A-Z][a-z'’-]+$/.test(b.w) && EN_NAMES.has(a.w.toLowerCase()) &&
        !EN_STOP.has(b.w) && !EN_NAMES.has(b.w.toLowerCase()) && b.w.length > 1) {
        out.push({ cat: 'fio', start: a.s, end: b.e, value: text.slice(a.s, b.e) });
      }
    }
  }

  // --- Адреса ---
  function ci(word) {
    return word.replace(/\p{L}/gu, ch => {
      const lo = ch.toLowerCase(), up = ch.toUpperCase();
      return lo === up ? ch : `[${lo}${up}]`;
    });
  }
  const STREET_KW = [
    ci('ул') + '\\.', ci('ул') + '(?=\\s)', ci('улица'), ci('улице'), ci('улицы'), ci('пр-т') + '\\.?', ci('пр') + '\\.', ci('просп') + '\\.',
    ci('проспект'), ci('проспекте'), ci('пер') + '\\.', ci('переулок'), ci('ш') + '\\.', ci('шоссе'), ci('наб') + '\\.', ci('набережная'),
    ci('б-р') + '\\.?', ci('бульвар'), ci('пл') + '\\.', ci('площадь'), ci('мкр') + '\\.?', ci('мкрн') + '\\.?', ci('микрорайон'),
    ci('кв-л') + '\\.?', ci('квартал'), ci('проезд'), ci('пр-д') + '\\.?', ci('туп') + '\\.', ci('тупик'), ci('аллея'), ci('массив'),
    ci('ж') + '\\/' + ci('м'), ci('махалля'), ci('маҳалла'),
  ].join('|');
  const STREET_SUF = [
    ci('ko') + A + '?' + ci('chasi'), ci('tor ko') + A + '?' + ci('chasi'), ci('kochasi'), ci('mahallasi'), ci('mahalla'), ci('massivi'),
    ci('mavzesi'), ci('кўчаси'), ci('кучаси'), ci('проспекти'), ci('шоҳ кўчаси'), ci('street'), ci('avenue'), ci('road'), ci('st') + '\\.',
    ci('ave') + '\\.', ci('mavzesi'), ci('тор кўчаси'), ci('даҳаси'), ci('dahasi'),
  ].join('|');
  const HOUSE = `(?:${ci('д')}\\.|${ci('дом')}|${ci('д')}(?=\\s*\\d)|${ci('uy')}|№)?\\s*\\d{1,4}[а-яa-z]?(?:\\/\\d{1,4}[а-яa-z]?)?`;
  const EXTRA = `(?:,?\\s*(?:${ci('корп')}\\.?|${ci('к')}\\.|${ci('стр')}\\.?|${ci('кв')}\\.?|${ci('квартира')}|${ci('оф')}\\.?|${ci('офис')}|${ci('kv')}\\.?|${ci('xonadon')}|${ci('подъезд')}|${ci('эт')}\\.?|${ci('этаж')})\\s*\\d{1,4}[а-яa-z]?)`;
  const PREFIX = `(?:(?<![\\p{L}\\p{N}])\\d{6},?\\s*)?(?:(?:${ci('г')}\\.|${ci('город')}|${ci('гор')}\\.|${ci('пос')}\\.|${ci('пгт')}|${ci('с')}\\.|${ci('sh')}\\.|${ci('shahri')})\\s*[\\p{Lu}][\\p{L}\\-]+,?\\s*)?`;
  const ST_NAME_CAP = `(?:\\d{1,3}-?(?:я|й|го)?\\s)?[\\p{Lu}][\\p{L}\\-]+(?:\\s[\\p{Lu}\\p{N}][\\p{L}\\-]*){0,3}`;
  const ST_NAME_ANY = `[\\p{L}\\-]{2,}(?:\\s[\\p{L}\\-]{2,}){0,2}`;
  const ADDR_RE = [
    // ул. Ленина, д. 5, кв. 12
    new RegExp(`${PREFIX}(?<![\\p{L}])(?:${STREET_KW})\\s*${ST_NAME_CAP}(?:,?\\s*${HOUSE}${EXTRA}*)?`, 'gu'),
    // ул. ленина 5 (имя строчными, но есть номер дома)
    new RegExp(`${PREFIX}(?<![\\p{L}])(?:${STREET_KW})\\s*${ST_NAME_ANY},?\\s*${HOUSE}${EXTRA}*`, 'gu'),
    // Amir Temur ko'chasi, 15 / Baker Street 221b / Навоий кўчаси 5
    new RegExp(`${NB}[A-Z][a-z'ʻ‘’\`ʼ\\-]+(?:\\s[A-Z0-9][a-z'ʻ‘’\`ʼ\\-]*){0,2}\\s(?:${STREET_SUF})(?![\\p{L}])(?:,?\\s*${HOUSE}${EXTRA}*)?`, 'gu'),
    new RegExp(`${NB}[${UPC}][${LOC}'ʻ‘’\`ʼ\\-]+(?:\\s[${UPC}0-9][${LOC}'ʻ‘’\`ʼ\\-]*){0,2}\\s(?:${STREET_SUF})(?![\\p{L}])(?:,?\\s*${HOUSE}${EXTRA}*)?`, 'gu'),
    // д. 5, кв. 12
    new RegExp(`(?<![\\p{L}])(?:${ci('д')}\\.|${ci('дом')})\\s*\\d{1,4}[а-яa-z]?(?:\\/\\d{1,4})?${EXTRA}+`, 'gu'),
  ];

  const ADDR_RE_REG = [['ru_ru', 'uz_ru'], ['ru_ru', 'uz_ru'], ['uz_uz', 'us_en'], ['uz_ru'], ['ru_ru', 'uz_ru']];

  // --- Организации ---
  const LF_PRE = '(?:ООО|ОАО|ЗАО|ПАО|НАО|АО|ИП|НКО|ГУП|МУП|ФГУП|ФГБУ|ГБУ|ГКУ|МБУ|МКУ|АНО|ТОО|ЧП|ЧУП|СП|МЧЖ|ХК|АЖ|ҚК|ДУК|УП|OOO|MChJ|MCHJ|XK|AJ|QK|LLC|JSC|PJSC|CJSC|OJSC|LLP)';
  const LF_SUF = '(?:LLC|Ltd\\.?|Inc\\.?|GmbH|JSC|PLC|Corp\\.?|AG|MChJ|MCHJ|XK|AJ|QK|МЧЖ|ХК|АЖ|ООО|LLP)';
  const QUOTED = '[«"“„][^«»"”“„\\n]{1,80}[»"”“]';
  const ORG_NAME = '[\\p{Lu}][\\p{L}\\p{N}&\\-]*(?:\\s[\\p{Lu}][\\p{L}\\p{N}&\\-]*){0,3}';
  const ORG_RE = [
    new RegExp(`(?<![\\p{L}])${LF_PRE}\\s*(?:${QUOTED}|${ORG_NAME})`, 'gu'),
    new RegExp(`(?:${QUOTED}|(?<![\\p{L}])${ORG_NAME}),?\\s${LF_SUF}(?![\\p{L}])`, 'gu'),
  ];
  const ORG_KW = /(?:компани[яиюей]|организаци[яиюей]|фирм[аыеуой]+|предприяти[еяюи]|банк[аеу]?|завод[аеу]?|корпораци[яиюей]|холдинг[аеу]?|kompaniya|tashkilot)\s+([«"“„][^»"”“\n]{1,80}[»"”“])/giu;

  const PROJECT_RE = [
    /(?:проект[\p{L}]*|project|loyiha[\p{L}]*|лойиҳа[\p{L}]*|лойиха[\p{L}]*)\s+([«"“„][^»"”“\n]{1,60}[»"”“])/giu,
    /(?:[Пп]роект[\p{L}]*|[Pp]roject|[Ll]oyiha[\p{L}]*)\s+([\p{Lu}][\p{L}\p{N}_\-]{2,}(?:[\s\-][\p{Lu}\p{N}][\p{L}\p{N}_\-]*)?)/gu,
  ];

  // --- пользовательские списки ---
  function listRegex(terms, opts) {
    terms = (terms || []).map(t => String(t).trim()).filter(Boolean);
    if (!terms.length) return null;
    terms.sort((a, b) => b.length - a.length);
    const body = terms.map(t => t.split('*').map(escapeRe).join('[\\p{L}\\p{N}_.\\-]*')).join('|');
    const pre = opts && opts.sub ? '(?:[\\p{L}\\p{N}\\-]+\\.)*' : '';
    const post = opts && opts.fqdn ? '(?:\\.[\\p{L}\\p{N}\\-]+)*' : '';
    const lb = opts && (opts.sub || opts.fqdn) ? '(?<![\\p{L}\\p{N}_.\\-])' : '(?<![\\p{L}\\p{N}_])';
    try { return new RegExp(`${lb}${pre}(?:${body})${post}(?![\\p{L}\\p{N}_])`, 'giu'); } catch (e) { return null; }
  }

  // ---------- память хэшей (вручную скрытые слова и фразы) ----------
  // Хранится только SHA-256(соль + нормализованная фраза), сама фраза не сохраняется.
  function sha256hex(str) {
    const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
      0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
      0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
      0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
    const bytes = Array.from(unescape(encodeURIComponent(str)), c => c.charCodeAt(0));
    const l = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (let i = 7; i >= 0; i--) bytes.push(i >= 4 ? 0 : (l >>> (i * 8)) & 0xff);
    let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const w = new Array(64);
    const r = (x, n) => (x >>> n) | (x << (32 - n));
    for (let o = 0; o < bytes.length; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = (bytes[o + i * 4] << 24) | (bytes[o + i * 4 + 1] << 16) | (bytes[o + i * 4 + 2] << 8) | bytes[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) {
        const s0 = r(w[i - 15], 7) ^ r(w[i - 15], 18) ^ (w[i - 15] >>> 3), s1 = r(w[i - 2], 17) ^ r(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H = H.map((x, i) => (x + [a, b, c, d, e, f, g, h][i]) | 0);
    }
    return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
  }
  const UNIT_RE = /[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu;
  function units(text) {
    const out = [];
    UNIT_RE.lastIndex = 0;
    let m;
    while ((m = UNIT_RE.exec(text))) out.push({ s: m.index, e: m.index + m[0].length, t: m[0].toLowerCase().replace(/ё/g, 'е') });
    return out;
  }
  function phraseKey(phrase) { return units(phrase).map(u => u.t).join(' '); }
  function hashPhrase(salt, phrase) { return sha256hex(salt + '\u0000' + phraseKey(phrase)).slice(0, 32); }
  function newSalt() {
    const a = new Uint8Array(16);
    (globalThis.crypto || {}).getRandomValues ? globalThis.crypto.getRandomValues(a) : a.forEach((_, i) => { a[i] = rnd(256); });
    return Array.from(a, b => b.toString(16).padStart(2, '0')).join('');
  }
  // memory: { version: 1, groups: [{ salt, items: [{ h, n, t }] }] } — n: число слов/знаков во фразе, t: дата
  function emptyMemory() { return { version: 1, groups: [] }; }
  function memoryCount(mem) { return ((mem && mem.groups) || []).reduce((s, g) => s + g.items.length, 0); }
  function memoryAdd(mem, phrases) {
    mem = mem && mem.groups ? mem : emptyMemory();
    if (!mem.groups.length) mem.groups.push({ salt: newSalt(), items: [] });
    const g = mem.groups[0];
    const have = new Set(mem.groups.flatMap(x => x.items.map(i => x.salt + i.h)));
    for (const p of phrases) {
      const n = units(p).length;
      if (!n) continue;
      const h = hashPhrase(g.salt, p);
      if (have.has(g.salt + h)) continue;
      // уже запомнено в другой группе (импорт) — проверим
      if (mem.groups.some(x => x !== g && x.items.some(i => i.h === hashPhrase(x.salt, p)))) continue;
      g.items.push({ h, n, t: new Date().toISOString().slice(0, 10) });
      have.add(g.salt + h);
    }
    return mem;
  }
  function memoryMerge(mem, imported) {
    mem = mem && mem.groups ? mem : emptyMemory();
    for (const ig of (imported && imported.groups) || []) {
      if (!ig || typeof ig.salt !== 'string' || !Array.isArray(ig.items)) continue;
      let g = mem.groups.find(x => x.salt === ig.salt);
      if (!g) { g = { salt: ig.salt, items: [] }; mem.groups.push(g); }
      const have = new Set(g.items.map(i => i.h));
      for (const it of ig.items) if (it && /^[0-9a-f]{16,64}$/.test(it.h) && +it.n > 0 && !have.has(it.h)) { g.items.push({ h: it.h, n: +it.n, t: it.t || '' }); have.add(it.h); }
    }
    return mem;
  }
  function createMemoryMatcher(mem) {
    const groups = ((mem && mem.groups) || []).filter(g => g.items.length).map(g => ({ salt: g.salt, set: new Set(g.items.map(i => i.h)), ns: Array.from(new Set(g.items.map(i => i.n))).sort((a, b) => b - a) }));
    const cache = new Map();
    return function match(text, out) {
      if (!groups.length) return;
      const u = units(text);
      if (u.length > 30000) return;
      for (const g of groups) {
        for (const n of g.ns) {
          for (let i = 0; i + n <= u.length; i++) {
            let key = u[i].t;
            for (let k = 1; k < n; k++) key += ' ' + u[i + k].t;
            const ck = g.salt + '|' + key;
            let h = cache.get(ck);
            if (h === undefined) { h = sha256hex(g.salt + '\u0000' + key).slice(0, 32); if (cache.size > 50000) cache.clear(); cache.set(ck, h); }
            if (g.set.has(h)) out.push({ cat: 'custom', start: u[i].s, end: u[i + n - 1].e, value: text.slice(u[i].s, u[i + n - 1].e) });
          }
        }
      }
    };
  }

  // Исключения, запомненные хэшем: значение с совпавшим хэшем не маскируется.
  function createExcluder(mem) {
    const groups = ((mem && mem.groups) || []).filter(g => g.items.length).map(g => ({ salt: g.salt, set: new Set(g.items.map(i => i.h)) }));
    return v => groups.some(g => g.set.has(hashPhrase(g.salt, v)));
  }

  function createDetector(settings, memory, excludeMemory) {
    const s = mergeSettings(settings);
    const on = id => s.categories[id] !== false;
    const kw = new Set((s.serverKeywords || []).map(x => String(x).toLowerCase().trim()).filter(Boolean));
    const SERVER_STOP = new Set(['web2', 'web3', 'web1', 'mp3', 'mp4', 'x86', 'x64', 'win10', 'win11']);
    const allow = new Set((s.allowlist || []).map(x => String(x).toLowerCase().trim()).filter(Boolean));
    const domAllow = (s.domainAllowlist || []).map(x => String(x).toLowerCase().trim()).filter(Boolean);
    const tlds = (s.internalTlds || []).map(x => String(x).toLowerCase().replace(/^\./, '').trim()).filter(Boolean);
    const internalRe = tlds.length
      ? new RegExp(`(?<![\\p{L}\\p{N}_.\\-@\\/])(?:[\\p{L}\\p{N}](?:[\\p{L}\\p{N}\\-]{0,61}[\\p{L}\\p{N}])?\\.)+(?:${tlds.map(escapeRe).join('|')})(?![\\p{L}\\p{N}_\\-])`, 'giu')
      : null;
    const lists = {
      custom: listRegex((s.lists.custom || []).filter(t => !/<mask>/i.test(t))),
      project: listRegex(s.lists.projects),
      server: listRegex(s.lists.servers, { fqdn: true }),
      domain: listRegex(s.lists.domains, { sub: true }),
      org: listRegex(s.lists.orgs),
    };
    const memMatch = createMemoryMatcher(memory);
    const isExcluded = createExcluder(excludeMemory);
    const customRes = [];
    const regexErrors = [];
    for (const line of s.customRegex || []) {
      const src = String(line).trim();
      if (!src) continue;
      try { customRes.push(new RegExp(src, 'giud')); } catch (e) { regexErrors.push(src + ' — ' + e.message); }
    }
    // Шаблоны «ключ=<mask>» из списка «Прочие слова»: маскируется только то, что на месте <mask>.
    for (const line of s.lists.custom || []) {
      if (!/<mask>/i.test(line)) continue;
      const parts = String(line).trim().split(/<mask>/i);
      const lit = p => p.split('*').map(x => escapeRe(x).replace(/\\?\s+/g, '\\s*').replace(/(=|:)/g, '\\s*$1\\s*')).join('[^\\s]*?');
      const src = (/^[\p{L}\p{N}_]/u.test(parts[0]) ? '(?<![\\p{L}\\p{N}_])' : '') +
        parts.map(lit).join('(["\'`]?[^\\s"\'`,;<>]+["\'`]?)');
      try { customRes.push(new RegExp(src, 'giud')); } catch (e) { regexErrors.push(line + ' — ' + e.message); }
    }

    function segIsServer(seg) {
      const l = seg.toLowerCase();
      if (kw.has(l)) return true;
      const m = /^([a-z0-9]*?[a-z])(\d{1,3})$/.exec(l);
      if (m && kw.has(m[1])) return true;
      // zbxsrv01 / appsrv2
      if (m) for (const k of kw) if (k.length >= 2 && (m[1].endsWith(k) || m[1].startsWith(k)) && m[1].length <= k.length + 8) return true;
      return false;
    }

    // protect — строки, которые уже являются заменами (вымышленные значения): их не трогаем.
    function detect(text, protect) {
      if (!text || typeof text !== 'string') return [];
      const neutral = neutralize(text, protect);
      return detectRaw(neutral)
        .filter(f => /[\p{L}\p{N}]/u.test(neutral.slice(f.start, f.end)))
        .map(f => Object.assign(f, { value: text.slice(f.start, f.end) }));
    }

    const regOn = id => s.regions[id] && s.regions[id].enabled;
    // категория включена глобально и хотя бы в одной из указанных стран
    const rc = (cat, regs) => on(cat) && regs.some(r => regOn(r) && s.regions[r].cats[cat] !== false);
    const dateLangs = [];
    if (rc('date', ['ru_ru', 'uz_ru'])) dateLangs.push('ru');
    if (rc('date', ['uz_ru'])) dateLangs.push('uzc');
    if (rc('date', ['uz_uz'])) dateLangs.push('uzl');
    if (rc('date', ['us_en'])) dateLangs.push('en');
    const anyReg = cat => rc(cat, REGIONS.map(r => r.id));

    function detectRaw(text) {
      const out = [];

      if (on('custom')) {
        memMatch(text, out);
        if (lists.custom) scan(text, lists.custom, 'custom', out);
        // Если в выражении есть группы — маскируются только они (именованная группа mask или все нумерованные).
        for (const re of customRes) {
          re.lastIndex = 0;
          let m;
          while ((m = re.exec(text))) {
            if (m[0].length === 0) { re.lastIndex++; continue; }
            const idx = m.indices || [];
            let spans = [];
            if (idx.groups && idx.groups.mask) spans = [idx.groups.mask];
            else for (let g = 1; g < idx.length; g++) if (idx[g]) spans.push(idx[g]);
            if (!spans.length) spans = [[m.index, m.index + m[0].length]];
            for (const [a, b] of spans) {
              let a2 = a, b2 = b;
              const v = text.slice(a, b);
              const q = /^(["'`])(.*)\1$/.exec(v);
              if (q && v.length > 2) { a2++; b2--; }
              if (b2 > a2) out.push({ cat: 'custom', start: a2, end: b2, value: text.slice(a2, b2) });
            }
          }
        }
      }
      if (on('secret')) {
        for (const re of SECRET_TOKENS) scan(text, re, 'secret', out);
        scan(text, SECRET_URL, 'secret', out, m => groupSpan(m, 1));
        scan(text, BEARER, 'secret', out, m => groupSpan(m, 1));
        scan(text, SECRET_KV, 'secret', out, (m) => {
          const v = m[2];
          if (PLACEHOLDER.test(v) || /^\u0001+$/.test(v)) return false;
          const off = m[0].lastIndexOf(v);
          return { start: m.index + off, end: m.index + off + v.length };
        });
        scan(text, SECRET_KW_LOOSE, 'secret', out, (m) => {
          const v = m[1];
          if (PLACEHOLDER.test(v) || !/[\d\W_]/u.test(v.replace(/[\p{L}]/gu, ''))) return false;
          if (!/\d|[^\p{L}\p{N}]/u.test(v)) return false;
          return groupSpan(m, 1);
        });
      }
      if (on('email')) scan(text, RE.email, 'email', out);
      if (on('maplink')) {
        scan(text, RE.url, 'maplink', out, (m) => {
          let u = m[0].replace(/[.,;:!?)\]]+$/, '');
          if (!isMapUrl(u)) return false;
          return { start: m.index, end: m.index + u.length };
        });
        scan(text, RE.coords, 'maplink', out, (m) => {
          const [a, b] = m[0].split(/\s*[,;]\s*/).map(Number);
          return Math.abs(a) <= 90 && Math.abs(b) <= 180;
        });
      }
      if (rc('pinfl', ['uz_ru', 'uz_uz'])) scan(text, RE.pinfl, 'pinfl', out, m => pinflValid(m[0]));
      if (on('card')) scan(text, RE.cardGrouped, 'card', out, (m) => {
        const d = m[0].replace(/\D/g, '');
        if (d.length < 13 || d.length > 19 || allSame(d)) return false;
        if (rc('pinfl', ['uz_ru', 'uz_uz']) && pinflValid(d) && d.length === 14) return false;
        return luhn(d) || (d.length === 16 && /^(8600|9860|5614|6262)/.test(d));
      });
      if (rc('passport', ['ru_ru'])) {
        scan(text, RE.passportSpaced, 'passport', out);
        const ctx = (m, t) => RE.passportKw.test(before(t, m.index, 50));
        scan(text, RE.passportCtx, 'passport', out, ctx);
        scan(text, RE.passportIntlCtx, 'passport', out, ctx);
      }
      if (rc('passport', ['uz_ru', 'uz_uz'])) scan(text, RE.passportUz, 'passport', out);
      if (rc('passport', ['us_en'])) {
        scan(text, US.passport, 'passport', out, m => groupSpan(m, 1));
        scan(text, US.dl, 'passport', out, m => (/\d/.test(m[1]) ? groupSpan(m, 1) : false));
      }
      if (on('date') && (dateLangs.length || s.allDates)) detectDates(text, out, dateLangs, !!s.allDates);
      if (rc('inn', ['ru_ru'])) scan(text, RE.innPlain, 'inn', out, m => !allSame(m[0]) && innValid(m[0]));
      if (rc('inn', ['ru_ru', 'uz_ru', 'uz_uz'])) scan(text, RE.innCtx, 'inn', out, m => groupSpan(m, 1));
      if (rc('snils', ['ru_ru'])) {
        scan(text, RE.snils, 'snils', out, m => snilsValid(m[0]));
        scan(text, RE.snilsCtx, 'snils', out, m => groupSpan(m, 1));
      }
      if (rc('ssn', ['us_en'])) {
        scan(text, US.ssn, 'ssn', out);
        scan(text, US.ssnCtx, 'ssn', out, m => groupSpan(m, 1));
        scan(text, US.ein, 'ssn', out, m => groupSpan(m, 1));
      }
      if (rc('phone', ['ru_ru'])) { scan(text, RE.phoneRu, 'phone', out); scan(text, RE.phoneRuLocal, 'phone', out); }
      if (rc('phone', ['uz_ru', 'uz_uz'])) { scan(text, RE.phoneUz, 'phone', out); scan(text, RE.phoneUzLocal, 'phone', out); }
      if (rc('phone', ['us_en'])) scan(text, US.phone, 'phone', out);
      if (anyReg('phone')) {
        scan(text, RE.phoneIntl, 'phone', out, (m) => {
          const n = m[0].replace(/\D/g, '').length;
          return n >= 10 && n <= 15;
        });
        scan(text, RE.phoneCtx, 'phone', out, (m) => {
          const n = m[1].replace(/\D/g, '').length;
          return n >= 7 && n <= 15 ? groupSpan(m, 1) : false;
        });
      }
      if (on('ip')) {
        scan(text, RE.ipv4, 'ip', out);
        scan(text, RE.ipv6, 'ip', out, (m) => {
          const addr = m[0].split('/')[0];
          if ((addr.match(/:/g) || []).length < 2) return false;
          const dbl = addr.split('::').length - 1;
          if (dbl > 1) return false;
          const groups = addr.split(':').filter(Boolean);
          if (!groups.every(g => /^[0-9a-f]{1,4}$/i.test(g))) return false;
          if (dbl === 0) return groups.length === 8;
          return groups.length >= 1 && groups.length <= 7 && (groups.length >= 2 || /\d/.test(addr));
        });
      }
      if (on('server')) {
        if (lists.server) scan(text, lists.server, 'server', out);
        const chk = (m) => {
          let tok = m[0].replace(/\.+$/, '');
          if (!/\d/.test(tok) || SERVER_STOP.has(tok.toLowerCase())) return false;
          const segs = tok.split(/[\-_.]/);
          if (!segs.some(segIsServer)) return false;
          return { start: m.index, end: m.index + tok.length };
        };
        scan(text, RE.serverToken, 'server', out, chk);
        scan(text, RE.serverShort, 'server', out, chk);
      }
      if (on('domain')) {
        if (lists.domain) scan(text, lists.domain, 'domain', out);
        if (internalRe) scan(text, internalRe, 'domain', out);
        if (s.detectAllDomains) scan(text, RE.domainAny, 'domain', out, (m) => {
          const d = m[0].toLowerCase();
          const tld = d.slice(d.lastIndexOf('.') + 1);
          const first = d.slice(0, d.indexOf('.'));
          if (FILE_EXT.has(tld)) return false;
          if (!(/^[a-z]{2}$/.test(tld) || GTLDS.has(tld) || tld === 'рф' || tld.startsWith('xn--'))) return false;
          if (CODE_WORDS.has(first) && !/^[a-z]{2}$/.test(tld)) return false;
          // obj.name в коде: короткая «зона» + имя, похожее на переменную в camelCase
          if (/[a-z][A-Z]/.test(m[0])) return false;
          if (/^\d+(\.\d+)+$/.test(d)) return false;
          if (domAllow.some(a => d === a || d.endsWith('.' + a))) return false;
          return true;
        });
      }
      if (on('org')) {
        if (lists.org) scan(text, lists.org, 'org', out);
        for (const re of ORG_RE) scan(text, re, 'org', out);
        scan(text, ORG_KW, 'org', out, m => groupSpan(m, 1));
      }
      if (on('project')) {
        if (lists.project) scan(text, lists.project, 'project', out);
        for (const re of PROJECT_RE) scan(text, re, 'project', out, m => groupSpan(m, 1));
      }
      const trimEnd = (m) => { const v = m[0].replace(/[\s,]+$/, ''); return { start: m.index, end: m.index + v.length }; };
      ADDR_RE.forEach((re, i) => { if (rc('address', ADDR_RE_REG[i])) scan(text, re, 'address', out, trimEnd); });
      if (rc('address', ['us_en'])) { scan(text, US.address, 'address', out, trimEnd); scan(text, US.cityZip, 'address', out); scan(text, US.poBox, 'address', out); }
      if (on('fio')) detectFio(text, out, regs => regs.some(r => rc('fio', [r])));

      return resolve(out.filter(f => !allow.has(f.value.toLowerCase().trim()) && !isExcluded(f.value)), text);
    }

    return { detect, regexErrors, settings: s };
  }

  // Сортировка по началу; пересекающиеся совпадения сливаются в одно (берётся категория первого / более длинного).
  function resolve(list, text) {
    list.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start) || CAT[a.cat].prio - CAT[b.cat].prio);
    const res = [];
    for (const f of list) {
      const last = res[res.length - 1];
      if (last && f.start < last.end) {
        if (f.end > last.end) { last.end = f.end; last.value = text.slice(last.start, last.end); }
        continue;
      }
      res.push(Object.assign({}, f));
    }
    return res;
  }

  // Метки [PHONE_1] и уже подставленные вымышленные значения заменяем на \u0001 той же длины,
  // чтобы детекторы их не видели, а позиции в тексте не сдвинулись.
  const TAG_RE_G = /\[[A-Z]+_\d+\]/g;
  function neutralize(text, protect) {
    const spans = [];
    TAG_RE_G.lastIndex = 0;
    let m;
    while ((m = TAG_RE_G.exec(text))) spans.push([m.index, m.index + m[0].length]);
    for (const p of protect || []) {
      if (!p || p.length < 2) continue;
      let i = text.indexOf(p);
      while (i >= 0) { spans.push([i, i + p.length]); i = text.indexOf(p, i + p.length); }
    }
    if (!spans.length) return text;
    const a = text.split('');
    for (const [s0, e0] of spans) for (let i = s0; i < e0; i++) a[i] = '\u0001';
    return a.join('');
  }

  // ---------- вымышленные значения ----------
  const rnd = n => Math.floor(Math.random() * n);
  const pick = arr => arr[rnd(arr.length)];
  const digits = n => Array.from({ length: n }, () => rnd(10)).join('');
  const CONS = 'bdfgklmnprstvz', VOW = 'aeiou';
  function word(len) { let w = ''; for (let i = 0; i < len; i++) w += i % 2 ? VOW[rnd(5)] : CONS[rnd(CONS.length)]; return w; }
  function isCyr(s) { return /[а-яё]/i.test(s); }
  // Заменить цифры, начиная с позиции keep (по цифрам), сохранив формат
  function redigit(v, keep) {
    let k = 0;
    return v.replace(/\d/g, d => (k++ < keep ? d : String(rnd(10))));
  }
  function luhnFix(v) {
    // подогнать последнюю цифру под Луна
    const ds = v.replace(/\D/g, '');
    for (let c = 0; c < 10; c++) {
      const cand = ds.slice(0, -1) + c;
      if (luhn(cand)) { let i = 0; return v.replace(/\d/g, () => cand[i++]); }
    }
    return v;
  }
  function innFake(len) {
    for (let t = 0; t < 200; t++) { const d = (len === 12 ? '77' : '77') + digits(len - 2); if (innValid(d)) return d; }
    return digits(len);
  }
  const RU_M = ['Алексей', 'Борис', 'Виктор', 'Глеб', 'Денис', 'Егор', 'Захар', 'Игорь', 'Кирилл', 'Леонид', 'Матвей', 'Олег', 'Павел', 'Роман', 'Степан', 'Тимофей'];
  const RU_F = ['Алина', 'Вера', 'Галина', 'Дарья', 'Елена', 'Жанна', 'Зоя', 'Инна', 'Ксения', 'Лидия', 'Марина', 'Нина', 'Ольга', 'Полина', 'Софья', 'Юлия'];
  const RU_S = ['Смирнов', 'Кузнецов', 'Попов', 'Соколов', 'Лебедев', 'Козлов', 'Новиков', 'Морозов', 'Волков', 'Зайцев', 'Павлов', 'Семёнов', 'Голубев', 'Виноградов', 'Богданов', 'Воробьёв'];
  const RU_P = ['Андреев', 'Борисов', 'Викторов', 'Глебов', 'Денисов', 'Егоров', 'Олегов', 'Павлов', 'Романов', 'Степанов', 'Сергеев', 'Петров'];
  const LA_M = ['Sardor', 'Bekzod', 'Jasur', 'Otabek', 'Sanjar', 'Doniyor', 'Elyor', 'Aziz', 'Timur', 'Rustam', 'Anvar', 'Kamol'];
  const LA_F = ['Malika', 'Madina', 'Nodira', 'Zarina', 'Sevara', 'Nilufar', 'Kamola', 'Feruza', 'Dilnoza', 'Shahlo', 'Umida', 'Nargiza'];
  const LA_S = ['Aliyev', 'Karimov', 'Rahimov', 'Usmonov', 'Saidov', 'Tursunov', 'Ergashev', 'Nazarov', 'Yusupov', 'Qodirov', 'Ismoilov', 'Xolmatov'];
  const LA_P = ['Akmal', 'Botir', 'Shavkat', 'Rustam', 'Anvar', 'Olim', 'Hamid', 'Bahodir'];
  const UZ_C_M = ['Сардор', 'Бекзод', 'Жасур', 'Отабек', 'Санжар', 'Дониёр'];
  const UZ_C_F = ['Малика', 'Мадина', 'Нодира', 'Зарина', 'Севара', 'Нилуфар'];

  const EN_F_M = ['James', 'Robert', 'Daniel', 'Thomas', 'Kevin', 'Brian', 'Steven', 'Jason'];
  const EN_F_F = ['Laura', 'Emily', 'Rachel', 'Megan', 'Julia', 'Hannah', 'Grace', 'Diana'];
  const EN_F_S = ['Parker', 'Collins', 'Bennett', 'Hayes', 'Foster', 'Morgan', 'Reed', 'Cooper', 'Brooks', 'Sullivan'];
  function fakeFio(v) {
    const t0 = v.split(/\s+/)[0].toLowerCase().replace(/\.$/, '');
    if (/^(mr|mrs|ms|miss|dr|prof)$/.test(t0)) return v.split(/\s+/)[0] + ' ' + pick(EN_F_S);
    if (!isCyr(v) && EN_NAMES.has(t0)) {
      const fem = /^(mary|patricia|jennifer|linda|elizabeth|barbara|susan|jessica|sarah|karen|lisa|nancy|emily|anna|emma|olivia|sophia|grace|julia|laura)$/.test(t0) || /a$/.test(t0);
      return pick(fem ? EN_F_F : EN_F_M) + ' ' + pick(EN_F_S);
    }
    const cyr = isCyr(v);
    const female = /(?:вн|чн|qizi|қизи|кизи|ovna|evna|ichna)[а-яa-z]*\b/i.test(v) ||
      /(?:ова|ева|ёва|ина|ская|цкая|ova|eva|ina|skaya)(?:\s|$|,)/i.test(v) ||
      /(?:^|\s)(?:[А-ЯЁ][а-яё]+[ая]|[A-Z][a-z]+a)\s+[А-ЯЁA-Z][а-яёa-z]+(?:вна|vna)/.test(v);
    const fem = w => (female ? (cyr ? w + 'а' : w + 'a') : w);
    const surname = () => fem(cyr ? pick(RU_S) : pick(LA_S));
    const name = () => (cyr ? pick(female ? RU_F : RU_M) : pick(female ? LA_F : LA_M));
    const patr = () => (cyr ? pick(RU_P).replace(/ов$|ев$/, m => (m === 'ов' ? 'ов' : 'ев')) + (female ? 'на' : 'ич') : pick(LA_P) + (female ? 'ovna' : 'ovich'));
    const initial = () => (cyr ? 'АБВГДЕИКЛМНОПРСТ' : 'ABDEFIKLMNORST')[rnd(cyr ? 16 : 14)] + '.';
    const toks = v.split(/(\s+)/);
    let seenName = false;
    return toks.map((t, i) => {
      if (/^\s+$/.test(t) || !t) return t;
      if (/^(?:o['ʻ‘’`ʼ]?g['ʻ‘’`ʼ]?li|ugli|ўғли|угли|уғли|qizi|қизи|кизи)$/i.test(t)) return t;
      if (/^[A-ZА-ЯЁ]\.(?:\s?[A-ZА-ЯЁ]\.)?$/.test(t)) return t.split('.').filter(Boolean).map(() => initial()).join('');
      if (/(?:ич|вна|чна|ovich|evich|ovna|evna|ichna)[а-яa-z]{0,2}$/i.test(t)) return patr();
      const next = toks.slice(i + 1).find(x => x && !/^\s+$/.test(x));
      if (next && /^(?:o['ʻ‘’`ʼ]?g|ugli|ўғли|угли|qizi|қизи|кизи)/i.test(next)) return cyr ? pick(female ? UZ_C_F : UZ_C_M) : pick(LA_P);
      if (isName(t) && !isSurname(t) && !seenName) { seenName = true; return name(); }
      return surname();
    }).join('');
  }

  const ORG_RU = ['Альфа-Сервис', 'Вектор', 'Горизонт', 'Меридиан', 'Квант', 'Северный ветер', 'Луч', 'Импульс', 'Орбита', 'Стандарт Плюс'];
  const ORG_LA = ['Northwind', 'Bluestone', 'Greenfield', 'Silverline', 'Orion Group', 'Nova Systems', 'Sunrise', 'Pioneer Tech'];
  const PROJ_RU = ['Сатурн', 'Альтаир', 'Бриз', 'Гранит', 'Кедр', 'Полярис', 'Тайга', 'Янтарь'];
  const PROJ_LA = ['Nimbus', 'Aurora', 'Granite', 'Polaris', 'Cedar', 'Horizon', 'Quartz', 'Zephyr'];
  const SRV_W = ['orion', 'vega', 'atlas', 'lyra', 'nova', 'polar', 'kappa', 'sigma', 'cobalt', 'amber', 'falcon', 'tango'];
  const STREET_RU = ['Садовая', 'Лесная', 'Школьная', 'Солнечная', 'Цветочная', 'Озёрная', 'Берёзовая', 'Полевая'];
  const STREET_LA = ["Bog'bon", 'Yangi hayot', "Do'stlik", 'Bahor', 'Navbahor', 'Guliston'];

  const SECRET_PREFIX = /^(?:github_pat_|gh[pousr]_|glpat-|gl[a-z]{2,3}-|xox[a-z]-|sk-ant-(?:api\d+-)?|sk-(?:proj-|svcacct-|admin-)?|(?:sk|pk|rk)_(?:live|test)_|AKIA|ASIA|AIza|ya29\.|GOCSPX-|npm_|pypi-|dckr_pat_|hf_|SG\.|dop_v1_|ATATT3|AQVN|y[0-3]_|t1\.|shp[a-z]{2}_|key-|eyJ|https?:\/\/[^\/]+\/)/;
  function scramble(s) {
    return s.replace(/[A-Z]/g, () => String.fromCharCode(65 + rnd(26)))
      .replace(/[a-z]/g, () => String.fromCharCode(97 + rnd(26)))
      .replace(/\d/g, () => String(rnd(10)))
      .replace(/[а-яё]/g, () => 'абвгдежзиклмнопрстуфхцчшэюя'[rnd(27)])
      .replace(/[А-ЯЁ]/g, () => 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ'[rnd(27)]);
  }
  function fakeSecret(v) {
    const pem = /^(-----BEGIN [^-]+-----)([\s\S]*?)(-----END [^-]+-----)$/.exec(v);
    if (pem) return pem[1] + pem[2].replace(/[A-Za-z0-9+\/]/g, c => scramble(c)) + pem[3];
    const cred = /^([^:]+):(.+)$/.exec(v);
    if (cred && !/^https?$/i.test(cred[1]) && !/^\d+$/.test(cred[1]) && !SECRET_PREFIX.test(v)) return word(5) + ':' + scramble(cred[2]);
    const p = SECRET_PREFIX.exec(v);
    return p ? p[0] + scramble(v.slice(p[0].length)) : scramble(v);
  }

  const MONTH_SETS = [
    ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
    ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ];
  function fakeDate(v) {
    const pad = (x, len) => String(x).padStart(len, '0');
    const newDay = d => pad(1 + rnd(28), d.length);
    const newMonth = m => pad(1 + rnd(12), m.length);
    const newYear = (y) => {
      if (y.length === 2) return pad((+y + 1 + rnd(5)) % 100, 2);
      let n = +y + (rnd(2) ? 1 : -1) * (1 + rnd(4));
      if (n > new Date().getFullYear()) n = +y - (1 + rnd(4));
      return String(n);
    };
    let m = /^(\d{1,2})([./])(\d{4})$/.exec(v);
    if (m) return newMonth(m[1]) + m[2] + String(+m[3] + 1 + rnd(4));
    m = /^(\d{4})-(yil|йил)(\s+)(\d{1,2})-(.+)$/i.exec(v);
    if (m) {
      const set = MONTH_SETS[3];
      return newYear(m[1]) + '-' + m[2] + m[3] + (1 + rnd(28)) + '-' + set[rnd(12)];
    }
    m = /^(\d{4})([./-])(\d{1,2})\2(\d{1,2})$/.exec(v);
    if (m) return newYear(m[1]) + m[2] + newMonth(m[3]) + m[2] + newDay(m[4]);
    m = /^(\d{1,2})([./-])(\d{1,2})\2(\d{2,4})$/.exec(v);
    if (m) return newDay(m[1]) + m[2] + newMonth(m[3]) + m[2] + newYear(m[4]);
    // текстовые даты: день, месяц словом, год
    let out = v.replace(/(?<!\d)(?:19|20)\d{2}(?!\d)/, y => newYear(y));
    out = out.replace(/(?<![\d-])\d{1,2}(?!\d)/, d => newDay(d));
    for (const set of MONTH_SETS) {
      const re = new RegExp('(?<![\\p{L}])(' + set.join('|') + ')(?![\\p{L}])', 'iu');
      const mm = re.exec(out);
      if (mm) {
        let rep = set[rnd(12)];
        if (mm[1][0] === mm[1][0].toUpperCase()) rep = rep[0].toUpperCase() + rep.slice(1);
        out = out.slice(0, mm.index) + rep + out.slice(mm.index + mm[1].length);
        break;
      }
    }
    return out;
  }

  function fakeDomain(v) {
    const labels = v.split('.');
    const tld = labels.pop();
    return labels.map((l, i) => (i === labels.length - 1 || labels.length === 1 ? word(4) : word(Math.min(Math.max(l.length, 3), 6)))).concat(tld).join('.');
  }

  function fakeValue(cat, v, ctx) {
    switch (cat) {
      case 'email': {
        const at = v.lastIndexOf('@');
        const dom = v.slice(at + 1);
        const fd = ctx.domainFor(dom);
        return word(5) + '.' + word(4) + '@' + fd;
      }
      case 'domain': return fakeDomain(v);
      case 'phone': {
        const n = v.replace(/\D/g, '').length;
        const keep = /^\+?998/.test(v.replace(/[\s(]/g, '')) ? 5 : /^\+?7|^8/.test(v.replace(/[\s(]/g, '')) ? 4 : Math.min(2, n - 7);
        return redigit(v, Math.max(keep, 0));
      }
      case 'card': return luhnFix(redigit(v, 4));
      case 'inn': {
        const ds = v.replace(/\D/g, '');
        if (ds.length === 10 || ds.length === 12) return innFake(ds.length);
        return redigit(v, 1);
      }
      case 'pinfl': return String(1 + rnd(6)) + String(1 + rnd(28)).padStart(2, '0') + String(1 + rnd(12)).padStart(2, '0') + digits(2) + digits(7);
      case 'passport': return v.replace(/[A-Z]/g, () => 'ABCDEFGHKMNPRSTX'[rnd(16)]).replace(/\d/g, () => String(rnd(10)));
      case 'ip': {
        if (v.includes(':') && !/^\d+\.\d+\.\d+\.\d+:\d+$/.test(v)) return '2001:db8:' + word(0) + rnd(65535).toString(16) + '::' + rnd(65535).toString(16);
        const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)(.*)$/.exec(v);
        if (!m) return v;
        const a = +m[1], b = +m[2];
        const r = () => 1 + rnd(253);
        let ip;
        if (a === 10) ip = `10.${r()}.${r()}.${r()}`;
        else if (a === 192 && b === 168) ip = `192.168.${r()}.${r()}`;
        else if (a === 172 && b >= 16 && b <= 31) ip = `172.${16 + rnd(16)}.${r()}.${r()}`;
        else if (a === 127) ip = v.replace(m[5], '');
        else ip = `${pick(['203.0.113', '198.51.100', '192.0.2'])}.${r()}`;
        return ip + m[5];
      }
      case 'server': {
        const segs = v.split(/([\-_.])/);
        let first = true;
        return segs.map(sg => {
          if (/^[\-_.]$/.test(sg)) return sg;
          if (first) { first = false; const d = (sg.match(/\d+$/) || [''])[0]; return pick(SRV_W) + (d ? String(rnd(10 ** d.length)).padStart(d.length, '0') : ''); }
          return sg.replace(/\d+/g, d => String(rnd(10 ** d.length)).padStart(d.length, '0'));
        }).join('');
      }
      case 'org': {
        const lat = !isCyr(v.replace(/^(ООО|ОАО|ЗАО|ПАО|АО|ИП|МЧЖ|ХК|АЖ)\s*/, ''));
        const nm = lat ? pick(ORG_LA) : pick(ORG_RU);
        const q = /[«"“„]/.exec(v);
        if (q) return v.replace(/[«"“„][^«»"”“„]*[»"”“]/, (q[0] === '«' ? '«' : q[0]) + nm + (q[0] === '«' ? '»' : (q[0] === '„' ? '“' : q[0] === '“' ? '”' : '"')));
        const pre = /^(ООО|ОАО|ЗАО|ПАО|НАО|АО|ИП|OOO|LLC|JSC|MChJ|MCHJ|XK|AJ)\s*/.exec(v);
        const suf = /,?\s(LLC|Ltd\.?|Inc\.?|GmbH|JSC|PLC|Corp\.?|AG|MChJ|MCHJ|XK|AJ|QK|МЧЖ|ХК|АЖ|ООО|LLP)$/.exec(v);
        return (pre ? pre[0] : '') + nm + (suf ? suf[0] : '');
      }
      case 'project': {
        const q = /^[«"“„]/.test(v);
        const nm = isCyr(v) ? pick(PROJ_RU) : pick(PROJ_LA);
        return q ? v[0] + nm + v[v.length - 1] : nm;
      }
      case 'address':
        if (isCyr(v)) return `ул. ${pick(STREET_RU)}, д. ${1 + rnd(60)}` + (/кв|оф/i.test(v) ? `, кв. ${1 + rnd(150)}` : '');
        return `${pick(STREET_LA)} ko'chasi, ${1 + rnd(60)}`;
      case 'maplink':
        if (/^-?\d/.test(v)) return v.replace(/\d(?=\d*\s*(?:[,;]|$))|\d/g, (d, i) => (v.slice(0, i).includes('.') ? String(rnd(10)) : d)).replace(/^(-?\d+\.)(\d+)/, (m0, a, b) => a + digits(b.length));
        return 'https://maps.example.org/p/' + word(3) + digits(4);
      case 'fio': return fakeFio(v);
      case 'secret': return fakeSecret(v);
      case 'date': return fakeDate(v);
      case 'snils': {
        let n9;
        do { n9 = String(100 + rnd(899)) + digits(6); } while (+n9 <= 1001998);
        const c = String(snilsCtl(n9)).padStart(2, '0');
        return /^\d{11}$/.test(v.trim()) ? n9 + c : `${n9.slice(0, 3)}-${n9.slice(3, 6)}-${n9.slice(6)} ${c}`;
      }
      case 'ssn': return v.replace(/\d/g, (d, i) => (i === 0 ? String(1 + rnd(5)) : String(rnd(10))));
      default: return null;
    }
  }

  // ---------- маскирование ----------
  function normValue(cat, v) {
    v = v.trim().toLowerCase();
    if (['phone', 'card', 'inn', 'snils', 'pinfl', 'passport'].includes(cat)) return v.replace(/[^\da-z]/g, '');
    return v.replace(/\s+/g, ' ');
  }

  // mode: 'tags' — метки [PHONE_1]; 'fake' — вымышленные значения. Одно и то же значение всегда получает одну замену.
  function createMasker() {
    const byKey = new Map();   // mode|cat|norm -> replacement
    const byTag = new Map();   // replacement -> {tag, cat, value}
    const counters = {};
    const domainMap = new Map();
    const api = {
      tagFor(cat, value, mode) {
        mode = mode === 'fake' && cat !== 'custom' ? 'fake' : 'tags';
        const key = mode + '\u0000' + cat + '\u0000' + normValue(cat, value);
        let tag = byKey.get(key);
        if (!tag) {
          if (mode === 'fake') {
            const ctx = { domainFor: d => api.tagFor('domain', d, 'fake') };
            for (let i = 0; i < 20; i++) {
              const f = fakeValue(cat, value, ctx);
              if (f && f !== value && !byTag.has(f)) { tag = f; break; }
            }
          }
          if (!tag) {
            counters[cat] = (counters[cat] || 0) + 1;
            tag = `[${CAT[cat].tag}_${counters[cat]}]`;
          }
          byKey.set(key, tag);
          byTag.set(tag, { tag, cat, value });
        }
        return tag;
      },
      mask(text, findings, mode) {
        let out = '', pos = 0;
        for (const f of findings) {
          out += text.slice(pos, f.start) + api.tagFor(f.cat, f.value, mode);
          pos = f.end;
        }
        return out + text.slice(pos);
      },
      replacements() { return Array.from(byTag.keys()).filter(t => !/^\[[A-Z]+_\d+\]$/.test(t)); },
      unmask(text) { return unmaskWith(api.entries(), text); },
      entries() { return Array.from(byTag.values()); },
      load(entries) {
        for (const e of entries || []) {
          if (!CAT[e.cat] || byTag.has(e.tag)) continue;
          byTag.set(e.tag, e);
          const tagLike = /^\[[A-Z]+_(\d+)\]$/.exec(e.tag);
          byKey.set((tagLike ? 'tags' : 'fake') + '\u0000' + e.cat + '\u0000' + normValue(e.cat, e.value), e.tag);
          if (tagLike) counters[e.cat] = Math.max(counters[e.cat] || 0, +tagLike[1]);
        }
      },
      clear() { byKey.clear(); byTag.clear(); domainMap.clear(); for (const k in counters) delete counters[k]; },
    };
    return api;
  }

  // Обратная подстановка: метки и вымышленные значения -> исходные.
  function unmaskWith(entries, text) {
    const list = (entries || []).filter(e => e.tag && e.tag !== e.value).sort((a, b) => b.tag.length - a.tag.length);
    if (!list.length) return text;
    const m = new Map(list.map(e => [e.tag, e.value]));
    const re = new RegExp(list.map(e => escapeRe(e.tag)).join('|'), 'g');
    return text.replace(re, t => (m.has(t) ? m.get(t) : t));
  }

  function summarize(findings) {
    const g = {};
    for (const f of findings) (g[f.cat] = g[f.cat] || []).push(f.value);
    return CATEGORIES.filter(c => g[c.id]).map(c => ({ cat: c.id, label: c.label, values: g[c.id] }));
  }

  const api = { REGIONS, createExcluder, sha256hex, hashPhrase, phraseKey, emptyMemory, memoryAdd, memoryMerge, memoryCount, mergeFindings: (list, text) => resolve(list, text), CATEGORIES, CAT, DEFAULT_SETTINGS, mergeSettings, hostIn, siteProtected, createDetector, createMasker, unmaskWith, summarize, luhn, innValid, snilsValid, pinflValid, isMapUrl };
  global.PDGuard = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
