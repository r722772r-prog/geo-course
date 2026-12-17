// 付款成功 → 對到報名表 → 標已付款 → 寄確認信。只用假的試算表與假的 MailApp，不碰真的 Google。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';

class Sheet {
  constructor() { this.cells = []; this.textFormat = []; }
  getLastRow() { return this.cells.length; }
  getLastColumn() { return this.cells.reduce((max, row) => Math.max(max, row.length), 0); }
  setFrozenRows() {}
  appendRow(row) { this.cells.push([...row]); }
  getRange(a, b, rows = 1, cols = 1) {
    const sheet = this, style = {setFontWeight() { return this; }, setBackground() { return this; }};
    if (typeof a === 'string') return {...style, setNumberFormat(f) { sheet.textFormat.push([a, f]); return this; }};
    const set = (r, c, v) => { while (sheet.cells.length < r) sheet.cells.push([]); sheet.cells[r - 1][c - 1] = v; };
    return {...style,
      getValues: () => Array.from({length: rows}, (_, i) => Array.from({length: cols}, (_, j) => (sheet.cells[a - 1 + i] || [])[b - 1 + j] ?? '')),
      setValues(values) { values.forEach((row, i) => row.forEach((v, j) => set(a + i, b + j, v))); return this; },
      setValue(v) { set(a, b, v); return this; },
      setNumberFormat() { return this; },
    };
  }
}
const sheets = {'報名名單': new Sheet()};
const book = {getSheetByName: name => sheets[name] || null, insertSheet: name => (sheets[name] = new Sheet())};
const props = new Map([['REGISTRATION_SECRET', 'unit-test-secret'], ['REGISTRATION_SHEET_ID', 'unit-test-sheet']]);
const cache = new Map(), mails = [];
let uuid = 0, quota = 100, mailFails = false, lockFree = true;
const sandbox = {console: {log: () => {}}, Date, JSON, Math, Number, String, isFinite,
  Utilities: {DigestAlgorithm: {SHA_256: 'sha256'}, computeDigest: (_, s) => [...createHash('sha256').update(s).digest()], getUuid: () => `${String(++uuid).padStart(8, '0')}-89ab-4cde-8fff-123456789abc`, formatDate: (_, __, format) => format === 'yyyy-MM-dd' ? '2026-12-20' : '2026-12-20 21:00:00'},
  PropertiesService: {getScriptProperties: () => ({getProperty: k => props.get(k)})},
  SpreadsheetApp: {openById: () => book, flush: () => {}},
  LockService: {getScriptLock: () => ({tryLock: () => lockFree, releaseLock: () => {}})},
  CacheService: {getScriptCache: () => ({get: k => cache.get(k), put: (k, v) => cache.set(k, v)})},
  ContentService: {createTextOutput: value => ({setMimeType() { return this; }, value}), MimeType: {JSON: 'json'}},
  MailApp: {getRemainingDailyQuota: () => quota, sendEmail: (to, subject, body, options) => { if (mailFails) throw new Error('mail down'); mails.push({to, subject, body, options}); }}};
vm.createContext(sandbox); vm.runInContext(readFileSync('integrations/course-registration/Code.gs', 'utf8'), sandbox);
const post = body => JSON.parse(sandbox.doPost({postData: {contents: JSON.stringify(body)}}).value);

const V2 = '2027-01-23-ai-ip-v2', V3 = '2027-03-06-ai-ip-v3';
const term = {name: 'AI IP 兩日班｜2027/1/23–24', amount: 4900, closesAt: '2099-01-01T00:00:00+08:00'};
let n = 0;
const register = (phone, email, name = '王小明', version = V2, amount = 4900) => {
  const r = post({kind: 'course-registration', version, term: {...term, amount}, secret: 'unit-test-secret', rateKey: (++n).toString(16).padStart(64, 'a'),
    data: {requestId: `${String(n).padStart(8, '0')}-0000-4000-8000-123456789abc`, name, phone, email, goal: '測試帳號', consent: true, website: ''}});
  assert.equal(r.saved, true); return sheets['報名名單'].cells.length - 1;
};
sheets['報名名單'].appendRow(['登記編號', '送出識別碼', '內容核對碼', '登記時間（台北）', '姓名', '手機', 'Email', '想做的 AI IP 帳號', '課程', '金額', '付款狀態（主辦核對）', '藍新交易編號（主辦填）', '付款日期（主辦填）', '同意版本']);
const mail = {fromName: '超直白行銷', replyTo: 'course@example.com', subject: 'AI IP 兩日班｜報名成功', body: '{{name}} 你好\n收到你的學費 NT${{amount}} 了\n{{course}}\n{{tradeNo}}'};
const pay = (data, extra = {}) => post({kind: 'payment-notify', secret: 'unit-test-secret', status: 'SUCCESS', event: 'paid', term: {version: V2, name: term.name, amount: 4900}, mail,
  data: {Amt: '4900', PaymentType: 'CREDIT', MerchantOrderNo: 'EPG1', ...data}, ...extra});
const reg = i => sheets['報名名單'].cells[i];
const lastPayment = () => sheets['付款紀錄'].cells.at(-1);

// 1) 手機對到（付款頁填的格式不同也要對得到）：標已付款、寫交易編號與日期、寄一封信到報名表填的 Email
const a = register('0912345678', 'a@example.com');
let r = pay({TradeNo: '26122012345678901', PayerName: '王小明', PayerTel: '0912-345-678', PayerEmail: 'other@example.com'});
assert.deepEqual([r.ok, r.saved, r.matched, r.mailed, r.note], [true, true, true, true, '']);
assert.deepEqual(reg(a).slice(10, 13), ['已付款', '26122012345678901', '2026-12-20']);
assert.equal(mails.length, 1); assert.equal(mails[0].to, 'a@example.com'); assert.equal(mails[0].subject, 'AI IP 兩日班｜報名成功');
assert.equal(mails[0].body, '王小明 你好\n收到你的學費 NT$4,900 了\nAI IP 兩日班｜2027/1/23–24\n26122012345678901'); assert.equal(mails[0].options.name, '超直白行銷'); assert.equal(mails[0].options.replyTo, 'course@example.com', '學員回信要回到課程站指定的信箱');
assert.equal(sheets['付款紀錄'].cells[0].length, 13); assert.equal(sheets['付款紀錄'].cells[0][12], '確認信'); assert.equal(lastPayment()[12], '已寄'); assert.equal(lastPayment()[5], '26122012345678901');
assert.ok(sheets['付款紀錄'].textFormat.some(([range, format]) => range === 'F:J' && format === '@'), '交易編號與電話欄用純文字');

// 2) 藍新重送同一筆通知：不重複記、不重複寄
r = pay({TradeNo: '26122012345678901', PayerTel: '0912345678'});
assert.equal(r.duplicate, true); assert.equal(mails.length, 1); assert.equal(sheets['付款紀錄'].cells.length, 2);

// 3) 同一個人又付了一次（交易編號不同）：付款照記，但不會再寄、也不會動到已付款那一列
r = pay({TradeNo: '26122099999999999', PayerTel: '0912345678'});
assert.deepEqual([r.saved, r.matched, r.mailed], [true, false, false]); assert.equal(mails.length, 1); assert.equal(reg(a)[11], '26122012345678901'); assert.equal(lastPayment()[12], '報名名單對不到');

// 4) 金額不是這一期的學費（例如別的課程走同一個通知網址）：不對帳、不寄信
const b = register('0922000111', 'b@example.com');
r = pay({TradeNo: 'T-OTHER', Amt: '24800', PayerTel: '0922000111'});
assert.deepEqual([r.saved, r.matched, r.mailed], [true, false, false]); assert.equal(reg(b)[10], '待付款／待核對'); assert.equal(mails.length, 1);

// 5) 手機對不到時改用 Email 對（大小寫不分）
r = pay({TradeNo: 'T-EMAIL', PayerTel: '0999888777', PayerEmail: 'B@Example.com'});
assert.deepEqual([r.matched, r.mailed], [true, true]); assert.equal(reg(b)[10], '已付款'); assert.equal(mails.at(-1).to, 'b@example.com');

// 6) 只認這一期：別期的待付款列不會被標、也不會寄
const c = register('0933000222', 'c@example.com', '別期同學', V3, 4900);
r = pay({TradeNo: 'T-V3', PayerTel: '0933000222'});
assert.deepEqual([r.matched, r.mailed], [false, false]); assert.equal(reg(c)[10], '待付款／待核對'); assert.equal(mails.length, 2);

// 7) 寄信失敗：付款照記、報名表照標已付款，回報沒寄成功，讓主辦手動寄
const d = register('0944000333', 'd@example.com');
mailFails = true; r = pay({TradeNo: 'T-FAIL', PayerTel: '+886944000333'}); mailFails = false;
assert.deepEqual([r.saved, r.matched, r.mailed, r.note], [true, true, false, '寄信失敗']); assert.equal(reg(d)[10], '已付款'); assert.equal(lastPayment()[12], '寄信失敗'); assert.equal(mails.length, 2);

// 8) 今天寄信額度用完、信件內容不對：一樣標已付款，回報原因
const e = register('0955000444', 'e@example.com');
quota = 0; r = pay({TradeNo: 'T-QUOTA', PayerTel: '0955000444'}); quota = 100;
assert.deepEqual([r.matched, r.mailed, r.note], [true, false, '今天的寄信額度用完了']);
const f = register('0966000555', 'f@example.com');
r = pay({TradeNo: 'T-NOMAIL', PayerTel: '0966000555'}, {mail: {subject: '', body: 'x'}});
assert.deepEqual([r.matched, r.mailed, r.note], [true, false, '信件內容格式不對']); assert.equal(reg(f)[10], '已付款');
r = pay({TradeNo: 'T-NOMAIL2', PayerTel: '0955000444'}, {mail: undefined});
assert.equal(r.matched, false, 'e 已經標過已付款，不會再對到'); assert.equal(reg(e)[11], 'T-QUOTA');

// 9) 舊版課程站（沒帶期別和信）、取號完成、交易失敗：只記付款紀錄，不動報名表、不寄信
const g = register('0977000666', 'g@example.com');
r = post({kind: 'payment-notify', secret: 'unit-test-secret', status: 'SUCCESS', event: 'paid', data: {Amt: '4900', TradeNo: 'T-OLD', PayerTel: '0977000666'}});
assert.deepEqual([r.saved, r.matched, r.mailed, r.note], [true, false, false, '']); assert.equal(reg(g)[10], '待付款／待核對');
r = pay({TradeNo: 'T-CODE', PayerTel: '0977000666'}, {event: 'code_issued'});
assert.deepEqual([r.saved, r.matched, r.mailed], [true, false, false]); assert.equal(lastPayment()[1], '取號完成'); assert.equal(reg(g)[10], '待付款／待核對');
r = pay({TradeNo: 'T-BAD', PayerTel: '0977000666'}, {event: 'failed', status: 'MPG01001'});
assert.deepEqual([r.saved, r.matched], [true, false]); assert.equal(lastPayment()[1], '失敗'); assert.equal(reg(g)[10], '待付款／待核對');
// 取號之後真的付款（同一個交易編號、事件不同）：照樣對帳寄信
r = pay({TradeNo: 'T-CODE', PayerTel: '0977000666'});
assert.deepEqual([r.matched, r.mailed], [true, true]); assert.equal(reg(g)[10], '已付款'); assert.equal(mails.at(-1).to, 'g@example.com');

// 10) 拿不到鎖：付款照記，但不自動對帳
const h = register('0988000777', 'h@example.com');
lockFree = false; r = pay({TradeNo: 'T-BUSY', PayerTel: '0988000777'}); lockFree = true;
assert.deepEqual([r.saved, r.matched, r.note], [true, false, '系統忙線，沒有自動對帳']); assert.equal(reg(h)[10], '待付款／待核對');

// 11) 密鑰不對不收；姓名裡的換行不會跑進信裡；公式開頭的姓名寄出時不帶保護用的單引號
assert.equal(pay({TradeNo: 'T-X', PayerTel: '0988000777'}, {secret: 'wrong'}).error, 'unauthorized');
const i = register('0911222333', 'i@example.com', '=小\n美');
r = pay({TradeNo: 'T-NAME', PayerTel: '0911222333'});
assert.equal(r.mailed, true); assert.ok(mails.at(-1).body.startsWith('=小 美 你好\n'));
assert.equal(reg(i)[4], "'=小\n美", '試算表裡仍保留防公式的寫法');
// 回信地址格式不對（或想塞第二個收件人）：信照寄，但不帶回信地址
const j = register('0922333444', 'j@example.com');
r = pay({TradeNo: 'T-REPLY', PayerTel: '0922333444'}, {mail: {...mail, replyTo: 'a@example.com, b@example.com'}});
assert.equal(r.mailed, true); assert.equal(mails.at(-1).to, 'j@example.com'); assert.ok(!('replyTo' in mails.at(-1).options));

const pub = JSON.parse(sandbox.doGet().value); assert.equal(pub.accepts, 'term-from-site'); assert.equal(pub.mail, 'on-paid');
assert.equal(typeof sandbox.authorizeMail, 'function');
console.log('PASS paid-confirmation with mocked Sheets and MailApp only: match by phone then email, this term and amount only, mark paid once, one mail to the registered address, duplicate notify ignored, double payment and other products untouched, mail failure reported, old site payloads and non-paid events unchanged');
