import { openCourseCommunity } from "@/lib/course-community";
import { paidMail, registrationTerm, registrationVersion } from "@/lib/course-registration";
import { decryptTradeInfo, epgEventKind, pickEpgFields, pickPaymentFields, verifyCheckCode, verifyTradeSha } from "@/lib/newebpay";

export const runtime = "nodejs";
const ok = (body = "1") => new Response(body, { status: 200, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });

type EventKind = "paid" | "code_issued" | "failed";
// 試算表收件程式（Code.gs）回的結果：有沒有對到報名表、確認信有沒有寄出。
type ReceiverResult = { ok?: boolean; duplicate?: boolean; matched?: boolean; mailed?: boolean; note?: string };
// LINE 通知最多等收件程式這麼久；超過就先發通知，不讓付款通知卡住。
const RECEIVER_WAIT_MS = 9000;

async function readForm(request: Request): Promise<Record<string, string>> {
  const ct = request.headers.get("content-type") || "";
  const text = await request.text();
  if (text.length > 30000) return {};
  if (ct.includes("application/json")) { try { return JSON.parse(text); } catch { return {}; } }
  const out: Record<string, string> = {};
  new URLSearchParams(text).forEach((v, k) => { out[k] = v; });
  return out;
}

function linePush(token: string, to: string[], text: string) {
  return Promise.allSettled(to.map(id => fetch("https://api.line.me/v2/bot/message/push", {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ to: id, messages: [{ type: "text", text }] }), signal: AbortSignal.timeout(8000),
  })));
}

// 等 promise，但最多等 ms 毫秒；逾時回 undefined。
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<undefined>(resolve => { timer = setTimeout(() => resolve(undefined), ms); });
  return Promise.race([promise, timeout]).finally(() => { if (timer) clearTimeout(timer); });
}

// 通知最後一行：主辦接下來要不要動手。result 是 undefined 代表收件程式還沒回來，null 代表沒連上。
function nextStep(kind: EventKind, result: ReceiverResult | null | undefined) {
  if (kind === "code_issued") return "→ 先不用動，等付款成功再通知。";
  if (kind !== "paid") return "";
  if (result === undefined) return "→ 試算表還在處理。確認信有沒有寄出，請看報名試算表「付款紀錄」最右邊那一欄。";
  if (!result || result.ok !== true) return "→ 試算表沒有回應，這一筆可能沒記到，也沒有寄確認信。到報名試算表用手機號對，標已付款，再手動寄確認信。";
  if (result.duplicate) return "→ 這一筆之前通知過了，不用再處理。";
  if (typeof result.matched !== "boolean") return "→ 到報名試算表用手機號對，標已付款。（自動寄確認信還沒啟用）";
  if (result.matched && result.mailed) return "→ 已經對到報名表、標成已付款，確認信也自動寄出了。";
  if (result.matched) return `→ 已經對到報名表、標成已付款，但確認信沒寄出（${result.note || "原因不明"}），請手動寄。`;
  return `→ 兩日班報名表對不到這一筆（${result.note || "可能是別的課程，或付款時填了不同的手機"}），沒有自動寄信。如果是兩日班學員，到報名試算表用手機號對，標已付款，再手動寄確認信。`;
}

const taipeiNow = () => new Date().toLocaleString("zh-TW", { timeZone: "Asia/Taipei", hour12: false });

export async function POST(request: Request) {
  const hashKey = process.env.NEWEBPAY_HASH_KEY, hashIv = process.env.NEWEBPAY_HASH_IV;
  if (!hashKey || !hashIv) return ok("not_configured");
  const form = await readForm(request);

  let kind: EventKind; let fields: Record<string, string>; let status: string;
  if (form.TradeInfo && form.TradeSha) {
    // MPG 格式（備用）
    if (!verifyTradeSha(String(form.TradeInfo), String(form.TradeSha), hashKey, hashIv)) return ok("bad_signature");
    let decoded; try { decoded = decryptTradeInfo(String(form.TradeInfo), hashKey, hashIv); } catch { return ok("bad_payload"); }
    status = String(decoded.Status || ""); fields = pickPaymentFields(decoded.Result || {}); kind = status === "SUCCESS" ? "paid" : "failed";
  } else {
    // EPG 快速收款連結格式（主要）
    if (!verifyCheckCode(form, hashKey, hashIv)) return ok("bad_signature");
    status = String(form.Status || ""); fields = pickEpgFields(form); kind = epgEventKind(form);
  }

  // 課程 LINE 社群的連結和密碼（確認信最前面要用）。解不開就是 null：信裡改寫「另外傳給你」，下面的通知多一行提醒。
  const community = kind === "paid" ? openCourseCommunity() : null;
  const who = [fields.PayerName, fields.PayerTel, fields.PayerEmail].filter(Boolean).join("｜");
  const head = kind === "paid" ? "✅ 藍新付款成功" : kind === "code_issued" ? "🕒 藍新：對方已取得繳費代碼（尚未付款）" : `⚠️ 藍新交易失敗（${status}）`;
  const summary = (result: ReceiverResult | null | undefined) => [head,
    `金額：${fields.Amt || "?"}　方式：${fields.PaymentType || "?"}`,
    who ? `付款人：${who}` : "付款人：藍新未帶資料",
    fields.ConsigneeRemark ? `留言：${fields.ConsigneeRemark}` : "",
    `交易號：${fields.TradeNo || "?"}`,
    `時間：${taipeiNow()}`,
    kind === "paid" && !community ? "⚠️ 確認信沒有帶到 LINE 社群的連結和密碼，請手動傳給他。" : "",
    nextStep(kind, result),
  ].filter(Boolean).join("\n");

  // 付款成功時多帶這一期的期別與確認信內容：收件程式對到報名表就標已付款、寄確認信。
  const endpoint = process.env.COURSE_REGISTRATION_WEBAPP_URL, secret = process.env.COURSE_REGISTRATION_SECRET;
  const forward: Promise<ReceiverResult | null> = endpoint && secret
    ? fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
      body: JSON.stringify({ kind: "payment-notify", secret, status, event: kind, data: fields, receivedAt: new Date().toISOString(),
        ...(kind === "paid" ? { term: { version: registrationVersion, name: registrationTerm.name, amount: registrationTerm.amount }, mail: paidMail(community) } : {}) }),
      signal: AbortSignal.timeout(20000) }).then(response => response.json() as Promise<ReceiverResult>).catch(() => null)
    : Promise.resolve(null);

  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN, to = (process.env.LINE_NOTIFY_TO || "").split(",").map(s => s.trim()).filter(Boolean);
  const notify = token && to.length && kind !== "code_issued"
    ? (kind === "paid" ? withTimeout(forward, RECEIVER_WAIT_MS) : Promise.resolve(null)).then(result => linePush(token, to, summary(result)))
    : Promise.resolve(null);
  await Promise.allSettled([forward, notify]);
  return ok("1");
}

// community:on 代表確認信裡的 LINE 社群連結解得開（只回有沒有，不回內容）。
export async function GET() { return ok(`newebpay-notify ready｜community:${openCourseCommunity() ? "on" : "off"}`); }
