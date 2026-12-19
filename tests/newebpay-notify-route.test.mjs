// 付款通知路由：驗章 → 轉送試算表收件程式（付款成功時帶這一期與確認信）→ LINE 通知寫明確認信有沒有寄出。全部用假的 fetch。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as crypto from 'node:crypto';
const compile = path => ts.transpile(readFileSync(path, 'utf8'), {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020});
const reg = {}; vm.runInNewContext(compile('src/lib/course-registration.ts'), {exports: reg, Date, URL});
const pay = {}; vm.runInNewContext(compile('src/lib/newebpay.ts'), {exports: pay, require: () => crypto, Buffer, URLSearchParams, decodeURIComponent});

// 確認信內容：收件程式的限制內、有姓名與金額的替換位置、日期跟這一期對得上。社群連結帶得到、帶不到兩種都要過。
let community = {url: 'https://line.me/ti/g2/unit-test-ticket', password: 'pw1234'};
for (const mail of [reg.paidMail(community), reg.paidMail(null)]) {
  assert.equal(typeof mail.subject, 'string'); assert.ok(mail.subject.length <= 120 && !/[\u0000-\u001f]/.test(mail.subject));
  assert.ok(mail.body.length <= 6000 && mail.body.includes('{{name}}') && mail.body.includes('NT${{amount}}'));
  assert.ok(mail.body.includes('2027/1/23') && reg.registrationVersion.startsWith('2027-01-23'), '信裡的日期要跟這一期同一天');
  assert.ok(!/保證|名額|最後/.test(mail.body));
  assert.ok(/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(mail.replyTo), '回信地址要是一個信箱');
  assert.ok(mail.body.includes('https://higgsfield.ai?fpr=') && mail.body.includes('剪映') && mail.body.includes('https://course.chaozhibai.ai/refund'), '課前工具包和退費連結要在信裡');
}
// 加入 LINE 社群要放在信的最前面（問候和收款之後馬上就是），不能拖到後面；連結和密碼各自一行
const lines = reg.paidMail(community).body.split('\n');
assert.ok(lines.indexOf(community.url) > 0 && lines.indexOf(community.url) <= 6, '社群連結要在信的開頭');
assert.ok(lines.indexOf(community.url) < lines.indexOf('上課時間') && lines.includes('參加密碼 pw1234'));
// 社群沒設密碼：連結照樣在最前面，信裡不出現「參加密碼」那一行
const open = reg.paidMail({url: community.url, password: ''}).body.split('\n');
assert.ok(open.indexOf(community.url) > 0 && open.indexOf(community.url) <= 6 && !open.some(line => line.startsWith('參加密碼')) && open.length === lines.length - 1);
// 帶不到的時候不能留下半截連結，要寫會另外傳
assert.ok(!reg.paidMail(null).body.includes('line.me/ti') && !reg.paidMail(null).body.includes('參加密碼 ') && reg.paidMail(null).body.includes('我們會另外傳給你'));
// 這個倉庫是公開的：信的範本檔裡不能出現社群連結的明文
assert.ok(!/line\.me\/ti\//.test(readFileSync('src/lib/course-registration.ts', 'utf8')), '社群連結不能寫進 course-registration.ts');

const env = {NEWEBPAY_HASH_KEY: 'abcdefg', NEWEBPAY_HASH_IV: '1234567', COURSE_REGISTRATION_WEBAPP_URL: 'https://script.google.com/macros/s/unit-test/exec', COURSE_REGISTRATION_SECRET: 'unit-test-secret', LINE_CHANNEL_ACCESS_TOKEN: 'line-token', LINE_NOTIFY_TO: 'U1, U2'};
let receiver = async () => Response.json({ok: true, saved: true, matched: true, mailed: true, note: ''}), forwarded = [], pushed = [], timeoutMs = null;
const route = {};
vm.runInNewContext(compile('src/app/api/newebpay-notify/route.ts'), {exports: route, require: name => name.endsWith('newebpay') ? pay : name.endsWith('course-community') ? {openCourseCommunity: () => community} : reg, process: {env}, Response, Request, URLSearchParams, Promise, Date, JSON, AbortSignal,
  // 假的計時器：預設不觸發（收件程式一定先回來）；要測逾時的時候設 timeoutMs。
  setTimeout: fn => timeoutMs === null ? 0 : setTimeout(fn, timeoutMs), clearTimeout: id => { if (id) clearTimeout(id); },
  fetch: async (url, init) => {
    if (String(url).startsWith('https://api.line.me/')) { pushed.push({auth: init.headers.Authorization, ...JSON.parse(init.body)}); return new Response('{}'); }
    forwarded.push(JSON.parse(init.body)); return receiver();
  }});
const epg = (over = {}) => {
  const form = {Status: 'SUCCESS', Message: '%E6%8E%88%E6%AC%8A%E6%88%90%E5%8A%9F', MerchantID: '1422967', Amt: '4900', MerchantOrderNo: '840f022', TradeNo: '26122012345678901', PaymentType: 'CREDIT', PayerName: '王小明', PayerTel: '0912345678', PayerEmail: 'a@example.com', Card6No: '400022', Card4No: '2222', ...over};
  form.CheckCode = over.CheckCode || pay.expectedCheckCode(form, env.NEWEBPAY_HASH_KEY, env.NEWEBPAY_HASH_IV);
  return new Request('https://course.chaozhibai.ai/api/newebpay-notify', {method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams(form).toString()});
};
const send = async over => { forwarded = []; pushed = []; const response = await route.POST(epg(over)); return {status: response.status, text: await response.text()}; };

// 1) 付款成功、收件程式對到並寄出：轉送內容帶這一期與確認信，LINE 寫已自動寄出
let r = await send();
assert.deepEqual(r, {status: 200, text: '1'}); assert.equal(forwarded.length, 1);
assert.equal(forwarded[0].kind, 'payment-notify'); assert.equal(forwarded[0].event, 'paid'); assert.equal(forwarded[0].secret, 'unit-test-secret');
assert.deepEqual(forwarded[0].term, {version: reg.registrationVersion, name: reg.registrationTerm.name, amount: reg.registrationTerm.amount});
assert.deepEqual(forwarded[0].mail, JSON.parse(JSON.stringify(reg.paidMail(community)))); assert.ok(forwarded[0].mail.body.includes(community.url));
assert.ok(!pushed[0].messages[0].text.includes('LINE 社群'), '社群連結帶得到的時候通知不用多一行');
assert.equal(await (await route.GET()).text(), 'newebpay-notify ready｜community:on');
assert.ok(!('Card6No' in forwarded[0].data) && forwarded[0].data.PayerTel === '0912345678');
assert.equal(pushed.length, 2); assert.deepEqual(pushed.map(p => p.to), ['U1', 'U2']); assert.equal(pushed[0].auth, 'Bearer line-token');
assert.ok(pushed[0].messages[0].text.startsWith('✅ 藍新付款成功')); assert.ok(pushed[0].messages[0].text.endsWith('→ 已經對到報名表、標成已付款，確認信也自動寄出了。'));

// 1b) 社群連結解不開：信照寄（改寫會另外傳），LINE 多一行提醒手動傳，最後一行照舊
const lastLine = () => pushed[0].messages[0].text.split('\n').at(-1);
const saved = community; community = null; await send();
assert.deepEqual(forwarded[0].mail, JSON.parse(JSON.stringify(reg.paidMail(null)))); assert.ok(!forwarded[0].mail.body.includes('line.me/ti'));
assert.ok(pushed[0].messages[0].text.split('\n').includes('⚠️ 確認信沒有帶到 LINE 社群的連結和密碼，請手動傳給他。'));
assert.equal(lastLine(), '→ 已經對到報名表、標成已付款，確認信也自動寄出了。');
assert.equal(await (await route.GET()).text(), 'newebpay-notify ready｜community:off');
community = saved;

// 2) 對到但信沒寄出、對不到、重複通知、舊版收件程式、收件程式壞掉：LINE 最後一行各自說清楚要不要動手
receiver = async () => Response.json({ok: true, saved: true, matched: true, mailed: false, note: '寄信失敗'}); await send();
assert.equal(lastLine(), '→ 已經對到報名表、標成已付款，但確認信沒寄出（寄信失敗），請手動寄。');
receiver = async () => Response.json({ok: true, saved: true, matched: false, mailed: false, note: '報名名單對不到'}); await send();
assert.ok(lastLine().startsWith('→ 兩日班報名表對不到這一筆（報名名單對不到），沒有自動寄信。'));
receiver = async () => Response.json({ok: true, duplicate: true}); await send();
assert.equal(lastLine(), '→ 這一筆之前通知過了，不用再處理。');
receiver = async () => Response.json({ok: true, saved: true}); await send();
assert.equal(lastLine(), '→ 到報名試算表用手機號對，標已付款。（自動寄確認信還沒啟用）');
receiver = async () => new Response('<html>Authorization is required</html>', {status: 200}); r = await send();
assert.equal(r.text, '1'); assert.ok(lastLine().startsWith('→ 試算表沒有回應'));
receiver = async () => { throw new Error('network'); }; r = await send();
assert.equal(r.text, '1'); assert.ok(lastLine().startsWith('→ 試算表沒有回應'));

// 3) 收件程式太慢：LINE 先發，不等；付款通知照樣回 1
timeoutMs = 5; receiver = () => new Promise(resolve => setTimeout(() => resolve(Response.json({ok: true, saved: true, matched: true, mailed: true})), 60));
r = await send(); timeoutMs = null;
assert.equal(r.text, '1'); assert.ok(lastLine().startsWith('→ 試算表還在處理。'));

// 4) 取號完成：照樣轉送（不帶信）、不發 LINE；交易失敗：轉送、LINE 不寫下一步
receiver = async () => Response.json({ok: true, saved: true, matched: false, mailed: false, note: ''});
await send({Message: '%E5%8F%96%E8%99%9F%E6%88%90%E5%8A%9F', PaymentType: 'CVS', CVSCode: 'X123'});
assert.equal(forwarded[0].event, 'code_issued'); assert.ok(!('mail' in forwarded[0]) && !('term' in forwarded[0])); assert.equal(pushed.length, 0);
await send({Status: 'MPG01001'});
assert.equal(forwarded[0].event, 'failed'); assert.ok(!('mail' in forwarded[0])); assert.ok(pushed[0].messages[0].text.startsWith('⚠️ 藍新交易失敗（MPG01001）')); assert.ok(lastLine().startsWith('時間：'));

// 5) 簽章不對：不轉送、不通知
r = await send({CheckCode: 'F'.repeat(64)});
assert.equal(r.text, 'bad_signature'); assert.equal(forwarded.length, 0); assert.equal(pushed.length, 0);

// 6) 沒設定試算表收件網址：LINE 照發，提醒人工處理
delete env.COURSE_REGISTRATION_WEBAPP_URL; await send();
assert.equal(forwarded.length, 0); assert.ok(lastLine().startsWith('→ 試算表沒有回應'));
console.log('PASS newebpay-notify route with mocked fetch only: signature gate, paid events carry this term and the confirmation mail (community block first, fallback when it cannot be opened), LINE note reflects matched/mailed/unmatched/duplicate/old receiver/failed receiver/slow receiver, code_issued silent, card digits dropped');
