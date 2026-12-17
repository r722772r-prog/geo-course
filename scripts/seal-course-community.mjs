// 把課程 LINE 社群的加入連結和參加密碼加密成一串，貼到 src/lib/course-community.ts 的 SEALED。
// 這個倉庫是公開的，連結和密碼的明文不能進程式、不能進 git；加密後的那一串可以。
//
// 用法（三個值都從環境變數讀，不會把權杖印出來）：
//   COURSE_COMMUNITY_URL='https://line.me/ti/g2/…' COURSE_COMMUNITY_PASSWORD='…' node scripts/seal-course-community.mjs
// LINE_CHANNEL_ACCESS_TOKEN 要跟正式站（Vercel）設的是同一個，鑰匙是從它算出來的。
// 推上線後打開 https://course.chaozhibai.ai/api/newebpay-notify ，看到 community:on 才算對上。
// 換期、換連結、換密碼，或 LINE 權杖重發之後，都要重跑一次。
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";

export function sealCourseCommunity(url, password, token) {
  const key = createHash("sha256").update("course-community-v1\n" + token.trim()).digest();
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(JSON.stringify({ url, password }), "utf8"), cipher.final()]);
  return "v1." + Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = (process.env.COURSE_COMMUNITY_URL || "").trim(), password = (process.env.COURSE_COMMUNITY_PASSWORD || "").trim(), token = process.env.LINE_CHANNEL_ACCESS_TOKEN || "";
  if (!/^https:\/\/line\.me\/[\w\-./?=&%]+$/.test(url) || !/^[\x21-\x7e]{1,32}$/.test(password) || !token.trim()) {
    console.error("少了東西：COURSE_COMMUNITY_URL（https://line.me/ 開頭）、COURSE_COMMUNITY_PASSWORD、LINE_CHANNEL_ACCESS_TOKEN 三個都要有。");
    process.exit(1);
  }
  console.log(sealCourseCommunity(url, password, token));
}
