import type { Metadata } from "next";
import LegalShell, { Section } from "@/components/LegalShell";
import { refundRules } from "@/data/course";
export const metadata: Metadata = { title:"退費說明｜AI IP 兩日班", description:"AI IP 兩日班（2027/1/23–1/24）退費說明：2027/1/10（含）以前申請全額退費、1/11–1/17 退 50%、1/18 起不退費但可以轉讓名額給他人。以實際已付金額計算：學費 NT$4,900 全退 NT$4,900、退 50% 為 NT$2,450。說明怎麼來信申請、需要提供哪些資料、名額怎麼轉讓，以及主辦取消課程時的退費方式。", alternates:{canonical:"https://course.chaozhibai.ai/refund"} };
export default function RefundPage() { return <LegalShell title="退費說明" updated="2026 年 12 月 17 日">
<p>適用 2027/1/23–1/24 AI IP 兩日班（含 1/27 線上回顧）。依下列申請時間，以實際已付金額計算。</p>
<Section heading="一、退費時間"><div className="table-scroll"><table><thead><tr><th>申請時間</th><th>退費方式</th></tr></thead><tbody>{refundRules.map(([date,rule])=><tr key={date}><th>{date}</th><td>{rule}</td></tr>)}</tbody></table></div><p>時間以台灣時間為準；1/10 與 1/17 當日均包含在各該期間。</p></Section>
<Section heading="二、退款計算"><p>學費 NT$4,900：全退 NT$4,900；退 50% 為 NT$2,450。</p></Section>
<Section heading="三、申請方式"><p>請來信 <a href="mailto:chaozhibai.ai@gmail.com">chaozhibai.ai@gmail.com</a>，提供姓名、付款時填寫的手機號碼及申請事項。轉讓也請聯繫主辦辦理。</p></Section>
<Section heading="四、主辦取消課程"><p>若由主辦取消課程，退還實際已付課程費用。</p></Section>
</LegalShell>; }
