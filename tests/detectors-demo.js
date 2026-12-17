const P = require('../src/detectors.js');
const d = P.createDetector({lists:{projects:['Феникс'],servers:['backup-*'],domains:['mycompany.com'],orgs:['Рога и копыта'],custom:['секретное слово']}});
const cases = [
 'Иванов Иван Иванович, тел. +7 (912) 345-67-89',
 'Позвоните Алишеру: +998 90 123 45 67 или 90 123-45-67',
 'Почта ivan.petrov@mail.ru и admin@mycompany.com',
 'Паспорт 45 12 345678, серия 4512 345678',
 'Паспорт УЗ AA1234567, ID AD 1234567',
 'Карта 4276 3800 1234 5678 и 4111111111111111 и uzcard 8600 1234 5678 9012',
 'ИНН 7707083893, ИНН физлица 500100732259, СТИР 301234567',
 'ПИНФЛ 31507851234567',
 'Сервер zabbix-srv01 и 10.0.12.5, 192.168.1.0/24, fe80::1ff:fe23:4567:890a, srv-db-02.corp.local, web01, backup-nightly',
 'https://yandex.ru/maps/-/CDabc123 и https://maps.app.goo.gl/xyz и 41.311081, 69.240562',
 'Адрес: г. Москва, ул. Ленина, д. 5, кв. 12. Также Amir Temur ko\'chasi, 15 и пр-т Мира 10',
 'ООО «Рога и копыта», АО "Газпром", «Artel» MChJ, Acme Corp LLC',
 'проект «Феникс» и project Atlas, секретное слово',
 'Петров П.П. и И.И. Сидоров, Karimov Alisher Rustamovich, Aliyev Vali Karim o\'g\'li',
 'Встреча с Анной Смирновой, позвал Ивана Петровича',
 'Обычный текст: версия 1.2.3, utf-8, gpt-4, ES6, 2024-01-15, 10:30:00, std::vector, file.txt, mp3, Web3',
 'Hello world, this is a test. Section A. Page 12345678901234567',
];
for (const c of cases){ const f=d.detect(c); console.log('> '+c); for(const x of f) console.log('   ',x.cat.padEnd(9),JSON.stringify(x.value)); }
const m=P.createMasker(); const t=cases[0]; console.log(m.mask(t,d.detect(t)));
const neg = [
 'function foo(a, b) { return a.map(x => x * 2); } // see docs at developer.mozilla.org',
 'Запусти docker run -p 8080:80 nginx:1.25 и проверь kubectl get pods -n kube-system',
 'Заказ №123456 от 15.03.2024 на сумму 1 250 000 сум, артикул 4607001234567',
 'Встреча в понедельник в 10:00. Обсудим бюджет на Q3 и план продаж.',
 'Python 3.12.1 released, numpy==1.26.4, node v22.1.0, Windows 10, iPhone 15 Pro',
 'Москва — столица России. Ташкент — столица Узбекистана.',
 'Use SHA256 hash e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
 'Навоий кўчаси 5, Baker Street 221b, Привет Мир',
 'ООО «Ромашка» и «Artel» MChJ',
];
for (const c of neg){ const f=d.detect(c); console.log('N> '+c); for(const x of f) console.log('   ',x.cat.padEnd(9),JSON.stringify(x.value)); }
