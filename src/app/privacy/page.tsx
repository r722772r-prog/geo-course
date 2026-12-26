import type { Metadata } from "next";
import LegalShell, { Section } from "@/components/LegalShell";

export const metadata: Metadata = {
  alternates: { canonical: "https://course.chaozhibai.ai/privacy" },
  title: "隱私權政策｜AI IP 兩日班・超直白行銷",
  description:
    "超直白行銷課程報名資料的蒐集、使用、第三方服務、保存期間與個資權利說明。",
};

export default function PrivacyPage() {
  return (
    <LegalShell title="隱私權政策" updated="2026 年 12 月 26 日">
      <p>
        超直白行銷股份有限公司（以下稱「本公司」）重視你的個人資料保護。本政策說明本網站（course.chaozhibai.ai）與課程報名流程中，我們如何蒐集、使用與保護你的資料。
      </p>

      <Section heading="一、我們蒐集什麼資料">
        <ul className="list-none p-0 space-y-3">
          <li className="flex gap-3"><span className="text-[#AE445A] font-black shrink-0">▸</span><span><span className="font-black">課程報名資料</span>：你透過報名網站提供的姓名、手機、Email、想做的 AI IP 帳號及付款方案，以及登記時間與款項核對紀錄。請勿在報名表填寫卡號或完整銀行帳號。</span></li>
          <li className="flex gap-3"><span className="text-[#AE445A] font-black shrink-0">▸</span><span><span className="font-black">聯繫紀錄</span>：你透過官方 LINE 或 Email 與我們聯繫時的對話內容。</span></li>
          <li className="flex gap-3"><span className="text-[#AE445A] font-black shrink-0">▸</span><span>本網站<span className="font-black">不設置會員系統</span>；網站託管服務（Vercel）可能產生必要的技術性紀錄（如伺服器日誌）。</span></li>
          <li className="flex gap-3"><span className="text-[#AE445A] font-black shrink-0">▸</span><span><span className="font-black">廣告成效資料</span>：本網站裝有 Meta 像素（Meta Pixel）。你瀏覽本站時，Meta 會透過 Cookie 與瀏覽器、裝置資訊，記錄你看了哪些頁面，以及是否送出報名表、是否點選付款連結。本公司設定為不透過像素傳送你在報名表填寫的姓名、手機、Email 與填寫內容。</span></li>
        </ul>
      </Section>

      <Section heading="二、資料的使用目的">
        <ul className="list-none p-0 space-y-3">
          <li className="flex gap-3"><span className="text-[#AE445A] font-black shrink-0">▸</span><span>課程報名確認、行前通知、場次異動聯繫與退費作業。</span></li>
          <li className="flex gap-3"><span className="text-[#AE445A] font-black shrink-0">▸</span><span>你同意接收時，提供開課資訊與相關服務通知。</span></li>
          <li className="flex gap-3"><span className="text-[#AE445A] font-black shrink-0">▸</span><span>衡量本公司廣告的成效，並在 Facebook、Instagram 等 Meta 平台上，向曾造訪本站的人顯示本公司的課程資訊。</span></li>
        </ul>
        <p className="font-black">我們不會出售、出租或以其他方式將你的個人資料提供給與上述目的無關的第三方。</p>
      </Section>

      <Section heading="三、第三方服務">
        <p>
          本課程網站與報名服務由 Vercel 託管。你於本頁送出的報名資料，透過本公司 Google Apps Script 收件並保存於不公開的 Google 試算表，供授權團隊聯絡與人工核款；不再送至原 chatgpt.site 報名網站。為防止重複送出與濫用，系統另處理隨機登記識別碼與短期、不可逆的連線識別雜湊，不用於廣告追蹤。付款資料由藍新金流頁面蒐集；聯繫另使用 LINE 官方帳號與 Email。相關服務可能於境外處理資料，資料限本公司及履行上述目的所必要的受託服務者使用。你於各該平台提供的資料，同時受其隱私權政策規範。
        </p>
        <p>
          本網站使用 Meta Platforms, Inc. 提供的 Meta 像素。上述瀏覽與操作紀錄會傳送至 Meta，並可能於境外處理；Meta 如何使用這些資料，受其隱私政策規範。若你不希望這些紀錄用於個人化廣告，可在 Facebook 或 Instagram 的「廣告偏好設定」調整，或使用瀏覽器的阻擋追蹤功能；這不影響你瀏覽本站或報名。
        </p>
      </Section>

      <Section heading="四、資料保存與你的權利">
        <p>
          報名資料於課程服務目的完成後，僅保存必要期間。依個人資料保護法，你可隨時聯繫我們查詢、閱覽、補充、更正你的個人資料，或請求停止蒐集、處理、利用及刪除。
        </p>
      </Section>

      <Section heading="五、聯絡方式">
        <p>
          對本政策有任何疑問，或欲行使個資權利，請來信 <a href="mailto:chaozhibai.ai@gmail.com" className="text-[#AE445A] underline">chaozhibai.ai@gmail.com</a>，或透過<a href="https://line.me/R/ti/p/@740meybx" target="_blank" rel="noopener noreferrer" className="text-[#AE445A] underline">官方 LINE</a> 聯繫。
        </p>
      </Section>

      <Section heading="六、政策修訂">
        <p>本政策如有修訂，將公告於本頁並更新日期。</p>
      </Section>
    </LegalShell>
  );
}

