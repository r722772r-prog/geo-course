// 換期只改這一段：同意版本、藍新付款連結、付款截止時間、期別名稱與金額。
// 期別資訊由 /api/course-registration 帶給試算表收件程式（integrations/course-registration/Code.gs），Google 那邊不用跟著改。
// 課程 LINE 社群的連結和參加密碼不在這個檔案：換期時另外照 src/lib/course-community.ts 的說明重新產生那一串。
export const registrationVersion = "2027-01-23-ai-ip-v2";
export const paymentUrl = "https://core.newebpay.com/EPG/chaozhibai/VGKVTF";
export const registrationClosesAt = "2027-01-22T23:59:59+08:00";
export const registrationTerm = { name: "AI IP 兩日班｜2027/1/23–24", amount: 4900, closesAt: registrationClosesAt };
// 付款成功後自動寄給學員的確認信（報名成功＋課前工具包），換期時跟上面的日期一起改。
// 由試算表收件程式（Code.gs）寄出。寄件人是在 Google 那邊按授權、部署那支程式的 Google 帳號，不一定是課程信箱；
// replyTo 是學員按「回覆」時會回到的信箱，跟課程站頁尾的聯絡信箱同一個。
// 只有「這一期、金額相同、報名表上還在待付款」的那一筆才會寄。{{name}} 換成報名表填的姓名，{{amount}} 換成實際付款金額。
// community 是課程 LINE 社群的加入連結和參加密碼（社群沒設密碼時 password 是空字串，信裡就不寫那一行）：這個倉庫是公開的，兩個值不寫在這裡，
// 由 src/lib/course-community.ts 在伺服器上解開後帶進來；解不開時帶 null，信裡改寫「另外傳給你」。
// 內文上限 6000 字（Code.gs 會擋）。Higgsfield 的價格會變動，換期時重看官網的價格表 https://higgsfield.ai/pricing.md
// （2026-12-17 版：Plus 月繳第一個月 US$47、之後每月 US$59，未稅；台灣結帳會再加稅）。
export function paidMail(community: { url: string; password: string } | null) {
  return {
    fromName: "超直白行銷",
    replyTo: "chaozhibai.ai@gmail.com",
    subject: "AI IP 兩日班｜報名成功，上課資訊和課前準備",
    body: [
      "{{name}} 你好",
      "",
      "收到你的學費 NT${{amount}} 了",
      "AI IP 兩日班報名成功",
      "",
      ...(community ? [
        "第一件事，現在先加入課程的 LINE 社群",
        community.url,
        ...(community.password ? [`參加密碼 ${community.password}`] : []),
        "暱稱請用報名的名字，助教才對得到人",
        "上課連結、講義、公告都會貼在這裡",
        "人在海外加不進去的話，回這封信跟我們說",
      ] : [
        "課程的 LINE 社群",
        "加入連結，我們會另外傳給你",
        "上課連結、講義、公告都會貼在社群裡",
        "兩天內沒收到，回這封信跟我們說",
      ]),
      "",
      "上課時間",
      "2027/1/23（六）、1/24（日）",
      "每天 09:00 到 17:00，中午有午休",
      "08:50 可以先進會議室",
      "Google Meet 線上直播，請用電腦上課",
      "",
      "線上回顧",
      "2027/1/27（三）20:00 到 21:30",
      "",
      "兩天都有回放，課後可以重看 30 天",
      "",
      "上課前請先弄好下面四樣",
      "全部做完大約一小時",
      "最晚上課前一天要弄好",
      "",
      "一、註冊 Higgsfield",
      "兩天的角色圖和影片都在這裡做",
      "用這個連結註冊",
      "https://higgsfield.ai?fpr=zhibai-a0dd93",
      "帳號現在可以先註冊",
      "訂閱請等 1/16 之後再買",
      "太早買，上課前會被多扣一個月",
      "方案選 Plus，選 Monthly 月繳",
      "不要選 Annual 年繳",
      "第一個月官網價 US$47，加稅後結帳大約 US$49，約 NT$1,600",
      "第二個月起是每月 US$59，價格以結帳畫面為準",
      "訂閱好之後，上方點「影像」，模型選 GPT Image 2.6 Sunburst，隨便生一張圖",
      "生得出來就代表可以用",
      "訂閱會自動續扣，課程結束後不想繼續用，記得到帳號設定取消訂閱",
      "這是我們的推薦連結，你透過它訂閱，我們會拿到推薦獎金，你付的價錢一樣",
      "",
      "二、電腦裝好剪映",
      "剪輯、字幕、配音都在電腦上做，手機上有剪映不算",
      "到剪映官網下載電腦版",
      "https://www.jianying.com/",
      "裝好之後放一段影片或一張圖進去，加一行字，匯出一支 5 秒的影片",
      "能匯出就代表可以用",
      "",
      "三、裝字幕用的字型",
      "兩個都免費、可以商用，選一個裝就好",
      "思源宋體",
      "https://fonts.google.com/noto/specimen/Noto+Serif+TC",
      "源泉圓體",
      "https://github.com/ButTaiwan/gensen-font/releases",
      "下載後解壓縮，點兩下字型檔，按安裝",
      "重開剪映，在字型選單裡找得到就成功了",
      "",
      "四、想好你要做哪一種帳號",
      "自己的店或公司要用的",
      "想幫別人做、拿來接案的",
      "想把帳號養起來、之後接合作的",
      "再寫下 3 到 5 個想做的題目",
      "角色和帳號都在課堂上做，現在不用先準備",
      "",
      "另外請準備",
      "電腦，筆電或桌機都可以，請用 Chrome 瀏覽器",
      "耳機麥克風",
      "一個收得到驗證碼的 Email 和手機，第二天會開新的社群帳號",
      "一個 ChatGPT 或 Claude 帳號，免費版就夠",
      "",
      "退費和轉讓的規則",
      "https://course.chaozhibai.ai/refund",
      "",
      "哪一步卡住，直接回這封信",
      "或加官方 LINE @740meybx",
      "附上你在做哪一步、畫面顯示什麼、一張截圖",
      "",
      "超直白行銷",
    ].join("\n"),
  };
}
// 保險：付款連結還是佔位字樣時，正式站的建置直接失敗（Vercel 會留著上一版），免得把打不開的付款連結推上線。
if (paymentUrl.includes("TODO") && typeof process !== "undefined" && process.env.VERCEL_ENV === "production") throw new Error("paymentUrl 還是佔位字樣：先換成藍新新連結再上線。");

export type Registration = { requestId: string; name: string; phone: string; email: string; goal: string; consent: true; website: string };

export function parseRegistration(value: unknown, now = Date.now()): Registration {
  if (now > Date.parse(registrationClosesAt)) throw new Error("本期已停止新報名，請聯絡主辦。");
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("請確認報名資料。");
  const body = value as Record<string, unknown>;
  if (body.version !== registrationVersion || body.consent !== true) throw new Error("請閱讀並勾選報名須知與個資告知。");
  const field = (key: string, max: number) => {
    if (typeof body[key] !== "string") throw new Error("請完成所有必填欄位。");
    const text = body[key].trim();
    if (!text || text.length > max || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(text)) throw new Error("請確認欄位內容與長度。");
    return text;
  };
  const requestId = field("requestId", 36);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId)) throw new Error("請重新整理報名表再試。");
  const name = field("name", 60);
  const phone = field("phone", 30).replace(/[\s()-]/g, "").replace(/^\+886/, "0");
  if (!/^09\d{8}$/.test(phone)) throw new Error("手機請填台灣手機號碼，例如 0912345678。");
  const email = field("email", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("請確認 Email 格式。");
  const goal = field("goal", 1000);
  if (body.website && (typeof body.website !== "string" || body.website.trim())) throw new Error("資料驗證未通過，請稍後再試。");
  return { requestId, name, phone, email, goal, consent: true, website: "" };
}
