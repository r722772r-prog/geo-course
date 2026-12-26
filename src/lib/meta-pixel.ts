import { registrationTerm } from "@/lib/course-registration";

// Meta 像素「超直白課程站」。像素編號本來就會出現在網頁原始碼裡，不是密鑰，可以寫在這個公開倉庫。
// 轉換 API 的權杖才是密鑰，不放在這個檔案、也不進倉庫。
export const META_PIXEL_ID = "2066546427366876";
// 只在正式站啟動：本機開發、Vercel 預覽網址、自動測試都不送事件，廣告數字才不會被自己人的點擊弄髒。
export const META_PIXEL_HOST = "course.chaozhibai.ai";

type PixelEvent = "PageView" | "ViewContent" | "Lead" | "InitiateCheckout";
type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
};
declare global {
  interface Window { fbq?: Fbq; _fbq?: Fbq }
}

// 換期只要改 course-registration.ts，這裡的課名和金額會跟著變。
export const courseEvent = { content_name: registrationTerm.name, content_category: "course" };
export const courseValue = { ...courseEvent, value: registrationTerm.amount, currency: "TWD" };

// 啟動像素並送出第一個 PageView。回傳 true 表示這次才啟動；已經啟動過、或不是正式站，回傳 false。
export function startPixel(): boolean {
  if (typeof window === "undefined" || window.location.hostname !== META_PIXEL_HOST || window.fbq) return false;
  // 跟 Meta 給的安裝碼做同一件事：先放一個排隊用的 fbq，等 fbevents.js 載完再把排隊的事件送出去。
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.push = fbq; fbq.loaded = true; fbq.version = "2.0"; fbq.queue = [];
  window.fbq = fbq; window._fbq ||= fbq;
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
  // 關掉自動偵測：不讓像素自己去抓按鈕文字和頁面資料，只送下面明寫的四種事件。
  fbq("set", "autoConfig", false, META_PIXEL_ID);
  // init 不帶任何使用者資料：姓名、手機、Email 都不傳給 Meta。
  // 事件管理工具裡的「自動進階配對」也要保持關閉；打開的話像素會把表單裡的 Email、手機雜湊後送出，隱私權政策就要跟著改。
  fbq("init", META_PIXEL_ID);
  fbq("track", "PageView");
  return true;
}

// 送一個事件。像素沒啟動（不是正式站、被擋廣告外掛攔下）就什麼都不做，不影響報名。
// 只送事件名稱、課名和金額。登記編號、姓名、手機、Email 都不送：隱私權政策寫明這些不用於廣告追蹤。
export function trackPixel(event: PixelEvent, params?: Record<string, unknown>) {
  if (typeof window === "undefined" || typeof window.fbq !== "function") return;
  try { window.fbq("track", event, params ?? {}); } catch { /* 追蹤失敗不影響報名 */ }
}
