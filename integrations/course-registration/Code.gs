// Independent course-site registration receiver. No dependency on the old Sites app.
// Configure Script Properties with initializeRegistration, then deploy as a web app.
// 2026-12-17 起：期別（課程名稱、金額、付款截止時間、同意版本）由課程站伺服器帶進來，
// 換期只改課程站的 src/lib/course-registration.ts，這個檔不用再改、也不用重新部署。
const COURSE_REG_VERSION_FORMAT = /^\d{4}-\d{2}-\d{2}-ai-ip-v\d+$/;
const COURSE_REG_HEADERS = ['登記編號','送出識別碼','內容核對碼','登記時間（台北）','姓名','手機','Email','想做的 AI IP 帳號','課程','金額','付款狀態（主辦核對）','藍新交易編號（主辦填）','付款日期（主辦填）','同意版本'];

function initializeRegistration() {
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('REGISTRATION_SECRET')) props.setProperty('REGISTRATION_SECRET', Utilities.getUuid() + Utilities.getUuid());
  if (!props.getProperty('REGISTRATION_SHEET_ID')) {
    const book = SpreadsheetApp.create('超直白行銷｜AI IP 兩日班報名名單');
    book.setSpreadsheetTimeZone('Asia/Taipei');
    const sheet = book.getSheets()[0];
    sheet.setName('報名名單');
    sheet.appendRow(COURSE_REG_HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1,1,1,COURSE_REG_HEADERS.length).setFontWeight('bold').setBackground('#eee3df');
    sheet.getRange('E:H').setNumberFormat('@');
    props.setProperty('REGISTRATION_SHEET_ID', book.getId());
  }
  console.log('收件設定已就緒；名單與密鑰保存在此專案的指令碼屬性，未公開分享。');
}

function doGet() {
  return outputRegistration_({ok: true, service: 'course-registration', accepts: 'term-from-site'});
}

function doPost(e) {
  let body;
  try {
    const raw = e && e.postData && e.postData.contents;
    if (!raw || raw.length > 14000) return outputRegistration_({ok: false, error: 'invalid_request'});
    body = JSON.parse(raw);
  } catch (_) { return outputRegistration_({ok: false, error: 'invalid_request'}); }
  const props = PropertiesService.getScriptProperties();
  const secret = props.getProperty('REGISTRATION_SECRET');
  if (!secret || !body || body.secret !== secret) return outputRegistration_({ok: false, error: 'unauthorized'});
  if (body.kind === 'payment-notify') return recordPayment_(body, props);
  if (body.kind === 'story-request') return recordStoryRequest_(body, props);
  if (body.kind !== 'course-registration') return outputRegistration_({ok: false, error: 'invalid_request'});
  // 期別資訊只接受課程站伺服器帶來的（上面已核對密鑰），格式不對就不收。
  const version = body.version;
  if (typeof version !== 'string' || !COURSE_REG_VERSION_FORMAT.test(version)) return outputRegistration_({ok: false, error: 'invalid_request'});
  const term = body.term;
  if (!term || typeof term !== 'object') return outputRegistration_({ok: false, error: 'invalid_request'});
  const termName = typeof term.name === 'string' ? term.name.trim() : '';
  if (!termName || termName.length > 60 || /[\u0000-\u001f]/.test(termName)) return outputRegistration_({ok: false, error: 'invalid_request'});
  if (typeof term.amount !== 'number' || !Number.isInteger(term.amount) || term.amount < 1 || term.amount > 200000) return outputRegistration_({ok: false, error: 'invalid_request'});
  const closesAt = typeof term.closesAt === 'string' ? Date.parse(term.closesAt) : NaN;
  if (!isFinite(closesAt)) return outputRegistration_({ok: false, error: 'invalid_request'});
  const d = body.data;
  if (!d || typeof d !== 'object' || d.consent !== true || d.website) return outputRegistration_({ok: false, error: 'invalid_request'});
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(d.requestId || '')) return outputRegistration_({ok: false, error: 'invalid_request'});
  for (const pair of [['name',60],['phone',10],['email',254],['goal',1000]]) {
    const value = d[pair[0]];
    if (typeof value !== 'string' || !value.trim() || value.length > pair[1] || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)) return outputRegistration_({ok: false, error: 'invalid_request'});
  }
  if (!/^09\d{8}$/.test(d.phone) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return outputRegistration_({ok: false, error: 'invalid_request'});
  const sheetId = props.getProperty('REGISTRATION_SHEET_ID');
  if (!sheetId) return outputRegistration_({ok: false, error: 'not_configured'});
  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, JSON.stringify([d.name,d.phone,d.email,d.goal,version])).map(b => ('0'+((b+256)%256).toString(16)).slice(-2)).join('');
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return outputRegistration_({ok: false, error: 'busy'});
  try {
    const sheet = SpreadsheetApp.openById(sheetId).getSheetByName('報名名單');
    if (!sheet) return outputRegistration_({ok: false, error: 'not_configured'});
    const records = sheet.getLastRow() > 1 ? sheet.getRange(2,1,sheet.getLastRow()-1,COURSE_REG_HEADERS.length).getValues() : [];
    const previous = records.find(row => row[1] === d.requestId);
    if (previous) return previous[2] === digest ? outputRegistration_({ok: true, saved: true, id: previous[0]}) : outputRegistration_({ok: false, error: 'request_conflict'});
    if (Date.now() > closesAt) return outputRegistration_({ok: false, error: 'closed'});
    // 重複手機只在同一期裡比（第 14 欄「同意版本」相同才算）：上一期填過表的人，這一期可以再報。
    if (records.some(row => String(row[13]) === version && String(row[5]) === d.phone && !['已取消','已作廢'].includes(String(row[10])))) return outputRegistration_({ok: false, error: 'duplicate'});
    const cache = CacheService.getScriptCache();
    const rateKey = typeof body.rateKey === 'string' && /^[a-f0-9]{64}$/.test(body.rateKey) ? 'registration:'+body.rateKey : '';
    if (!rateKey) return outputRegistration_({ok: false, error: 'invalid_request'});
    const count = Number(cache.get(rateKey) || '0');
    if (count >= 10) return outputRegistration_({ok: false, error: 'rate_limited'});
    cache.put(rateKey,String(count+1),600);
    const id = 'IP-'+Utilities.getUuid().replace(/-/g,'').slice(0,12).toUpperCase();
    const safe = value => /^[=+\-@\t\r\n]/.test(value) ? "'"+value : value;
    sheet.appendRow([id,d.requestId,digest,Utilities.formatDate(new Date(),'Asia/Taipei','yyyy-MM-dd HH:mm:ss'),safe(d.name),d.phone,safe(d.email),safe(d.goal),safe(termName),term.amount,'待付款／待核對','','',version]);
    SpreadsheetApp.flush();
    return outputRegistration_({ok: true, saved: true, id: id});
  } catch (_) {
    // Never include submitted personal information in logs or public errors.
    return outputRegistration_({ok: false, error: 'storage_unavailable'});
  } finally { lock.releaseLock(); }
}

function outputRegistration_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}


// 藍新 Notify URL 轉來的付款紀錄（由課程站 /api/newebpay-notify 驗證簽章後轉送）。只記對帳欄位，不含卡號。
const PAYMENT_HEADERS = ['收到時間（台北）','事件','狀態','金額','付款方式','藍新交易編號','藍新訂單編號','付款人','電話','Email','留言給商店','對帳備註（主辦填）'];
function recordPayment_(body, props) {
  const sheetId = props.getProperty('REGISTRATION_SHEET_ID');
  if (!sheetId) return outputRegistration_({ok: false, error: 'not_configured'});
  const d = body.data || {};
  const book = SpreadsheetApp.openById(sheetId);
  let sheet = book.getSheetByName('付款紀錄');
  if (!sheet) {
    sheet = book.insertSheet('付款紀錄');
    sheet.appendRow(PAYMENT_HEADERS); sheet.setFrozenRows(1);
    sheet.getRange(1,1,1,PAYMENT_HEADERS.length).setFontWeight('bold').setBackground('#e3ece6');
  }
  const tradeNo = String(d.TradeNo || '');
  if (tradeNo) {
    const rows = sheet.getLastRow() > 1 ? sheet.getRange(2,2,sheet.getLastRow()-1,5).getValues() : [];
    if (rows.some(r => String(r[4]) === tradeNo && String(r[0]) === String(body.event || ''))) return outputRegistration_({ok: true, duplicate: true});
  }
  const safe = v => { const t = String(v == null ? '' : v); return /^[=+\-@\t\r\n]/.test(t) ? "'"+t : t; };
  const eventName = body.event === 'paid' ? '付款成功' : body.event === 'code_issued' ? '取號完成' : '失敗';
  sheet.appendRow([
    Utilities.formatDate(new Date(),'Asia/Taipei','yyyy-MM-dd HH:mm:ss'), eventName, safe(body.status), safe(d.Amt), safe(d.PaymentType),
    safe(tradeNo), safe(d.MerchantOrderNo), safe(d.PayerName || d.Name), safe(d.PayerTel || d.PayerPhone || d.Phone), safe(d.PayerEmail || d.Email), safe(d.ConsigneeRemark), ''
  ]);
  SpreadsheetApp.flush();
  return outputRegistration_({ok: true, saved: true});
}


// 官網「申請免費故事版」表單（由課程站 /api/story-request 轉送）。寫進同一份試算表的「故事版申請」分頁。
const STORY_HEADERS = ['申請編號','收到時間（台北）','申請方式','品牌／商品','給誰看','看完做什麼','最想讓他知道的一件事','放哪個平台','聯絡稱呼','LINE／聯絡方式','商品照片連結','延後公開至','處理狀態（主辦填）','備註（主辦填）'];
function recordStoryRequest_(body, props) {
  const sheetId = props.getProperty('REGISTRATION_SHEET_ID');
  if (!sheetId) return outputRegistration_({ok: false, error: 'not_configured'});
  const d = body.data || {};
  const id = String(body.id || '');
  if (!/^SB-[A-F0-9]{10}$/.test(id)) return outputRegistration_({ok: false, error: 'invalid_request'});
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return outputRegistration_({ok: false, error: 'busy'});
  try {
    const book = SpreadsheetApp.openById(sheetId);
    let sheet = book.getSheetByName('故事版申請');
    if (!sheet) {
      sheet = book.insertSheet('故事版申請');
      sheet.appendRow(STORY_HEADERS); sheet.setFrozenRows(1);
      sheet.getRange(1,1,1,STORY_HEADERS.length).setFontWeight('bold').setBackground('#f1e4e1');
    }
    const ids = sheet.getLastRow() > 1 ? sheet.getRange(2,1,sheet.getLastRow()-1,1).getValues() : [];
    if (ids.some(r => String(r[0]) === id)) return outputRegistration_({ok: true, saved: true, duplicate: true});
    const safe = v => { const t = String(v == null ? '' : v).slice(0, 600); return /^[=+\-@\t\r\n]/.test(t) ? "'"+t : t; };
    sheet.appendRow([
      id, Utilities.formatDate(new Date(),'Asia/Taipei','yyyy-MM-dd HH:mm:ss'), d.mode === 'private' ? '保密付費洽詢' : '免費故事版',
      safe(d.brand), safe(d.audience), safe(d.action), safe(d.message), safe(d.platform), safe(d.name), safe(d.line), safe(d.photoUrl), safe(d.release), '待聯絡', ''
    ]);
    SpreadsheetApp.flush();
    return outputRegistration_({ok: true, saved: true});
  } catch (_) {
    return outputRegistration_({ok: false, error: 'storage_unavailable'});
  } finally { lock.releaseLock(); }
}
