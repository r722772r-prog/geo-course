import { getGuides } from "@/lib/guides";
import { courseTitle, days, getPricing, notes, outcomes, positioning, registrationUrl, refundRules, takeawayNote, takeaways, units } from "@/data/course";
export const dynamic = "force-dynamic";
export function GET() {
 const price = getPricing();
 return new Response([
  `# ${courseTitle}`, "",
  "> 超直白行銷的 AI IP 兩日班，由白白主講，採全程線上實作。兩天從零做出一個 AI 角色、一組帳號、第一支影片，不用露臉、不用會拍會剪；學完可以帶作品申請超直白行銷的接案池（看作品決定，不是報名就進，案量不固定，不承諾收入）。", "",
  "主辦：超直白行銷股份有限公司；講師：超直白 白白。",
  positioning,
  "第二期：2027/1/23（六）–1/24（日）兩天線上直播（Google Meet），每天 09:00–17:00；2027/1/27（三）20:00–21:30 線上回顧。全程錄影可重看 30 天；課後到 2027/2/8，老師和助教在課程 LINE 社群回覆問題。付款截止 2027/1/22 23:59。付費報名過的學員（含第一期），之後每一期線上直播的兩日班都可以免費回來複訓，不限次數，作品點評以當期新學員優先。",
  "", "## 場次", ...days.map(([d,t,,c,h])=>`${d} ${t}｜${c} 報到｜${h}`),
  "", "## 兩天單元", ...units.flatMap((list, i) => [`Day ${i + 1}`, ...list.map(([t, d], j) => `${j + 1}. ${t}：${d}`)]),
  "", "## 兩天課程，你會得到", ...takeaways.map(([t, d]) => `- ${t}：${d}`), takeawayNote,
  "", "## 學完後你可以做什麼", ...outcomes.map(([t, d]) => `- ${t}：${d}`),
  "", "## 注意事項", ...notes.map(n => `- ${n}`),
  "", "## 費用", price.label, "以全額報名，由藍新金流付款。", "工具積分另自購約 NT$1,500。",
  "接案池：兩天課做出第一支，回家把作品做完，1/27 線上回顧帶回來；作品過關就拉進超直白行銷的接案池，之後業主的案子從池子裡找人做。進不進得了看作品，案量不固定，課程不承諾收入數字。",
  "團隊做的 AI 影片成品（非學員作品）見課程頁「團隊作品」段落；延伸教學：https://chaozhibai.ai/insights/real-video-into-ai-scene",
  "", "## 學習文章（報名前先讀）", ...getGuides().map(g => `- ${g.frontmatter.title}：https://course.chaozhibai.ai/guides/${g.slug}`),
  "", "## 退費", ...refundRules.map(([d,r])=>`${d}：${r}`),
  `報名：${registrationUrl}`, "退費：https://course.chaozhibai.ai/refund", "公司官網：https://chaozhibai.ai", "聯絡：chaozhibai.ai@gmail.com",
 ].join("\n"),{headers:{"Content-Type":"text/plain; charset=utf-8","Cache-Control":"no-store"}});
}
