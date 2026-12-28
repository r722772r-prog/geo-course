import { courseTitle } from "./course";
export const siteConfig = {
  name: "超直白行銷｜AI IP 兩日班", url: "https://course.chaozhibai.ai", lang: "zh-TW",
  seo: { title: courseTitle, description: "超直白 白白主講的 AI IP 兩日班，教你不露臉做一個 AI 虛擬網紅帳號。2027/1/23–1/24 兩天線上直播實作＋1/27 線上回顧，兩天從零做出一個 AI 角色、一組帳號、第一支影片，不用露臉、不用會拍會剪。學完可以帶作品申請超直白行銷的接案池：看作品決定，不是報名就進，案量不固定，不承諾收入。學費 NT$4,900，工具費另計。", keywords: ["AI IP 兩日班", "AI 虛擬網紅", "AI 虛擬網紅課程", "不露臉", "不露臉自媒體", "AI IP 帳號", "AI 角色帳號", "AI 影片課程", "超直白", "白白", "線上課程"] },
  jsonLd: { "@context": "https://schema.org", "@type": "EducationalOrganization", name: "超直白行銷", alternateName: ["超直白", "超直白行銷股份有限公司", "Chaozhibai", "chaozhibai", "超直白（Chaozhibai）"], legalName: "超直白行銷股份有限公司", taxID: "62086636", parentOrganization: { "@type": "Organization", "@id": "https://chaozhibai.ai/#organization", name: "超直白行銷", url: "https://chaozhibai.ai" }, url: "https://course.chaozhibai.ai", founder: { "@type": "Person", "@id": "https://chaozhibai.ai/about#baibai", name: "白白", alternateName: ["超直白", "超直白 白白", "Chaozhibai"], url: "https://chaozhibai.ai/about", sameAs: ["https://www.instagram.com/afra_0629/", "https://www.youtube.com/@Chaozhibai", "https://www.facebook.com/Chaozhibai.havefun/"] } },
  og: { locale: "zh_TW", type: "website" as const, image: "/instructor.webp" },
  footer: { copyright: "© 2026 超直白行銷股份有限公司" },
};
