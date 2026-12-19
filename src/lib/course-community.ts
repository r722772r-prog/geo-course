import { createDecipheriv, createHash } from "node:crypto";

// 課程 LINE 社群的加入連結和參加密碼（社群沒設密碼就是空字串）。這個倉庫是公開的，所以兩個值加密之後才放進來，明文不進程式、也不進 git。
// 解密的鑰匙用正式站本來就有的 LINE_CHANNEL_ACCESS_TOKEN 算出來，不用另外設環境變數。
// 解不開（權杖沒設、權杖重發過、這一串被改壞）就回 null：確認信會改寫「連結另外傳給你」，LINE 付款通知也會多一行提醒主辦手動傳。
// 換期、換連結、換密碼，或 LINE 權杖重發之後：照 scripts/seal-course-community.mjs 開頭寫的方式重新產生，把印出來的那一串貼回下面。
// 只能給伺服器上的程式用（付款通知路由），不要從瀏覽器端的元件引用。
const SEALED = "v1.neSnPc2pg8Z4qXBGl1FPkvsWSdhspBROuPXKCKkTfpQKXn1uAIUnoyDKJaTgppReYU7E1c9NdSh1mOnVZpgJFJ_n19MIX0LiH5bGD2z-DC13cvdFfF7roiOnLNIp6sdQRUlqnWJXWuf59btob4CQef9LQYogiAZOR5cTAvZKKpWVCFdv9OFKNm67OJv8O33WiFsQsxBpKWIXcBL9mVJcP0K0HrGpDPLMNtg6Zi48SfhffVRli6Hawg";

export type CourseCommunity = { url: string; password: string };

export function openCourseCommunity(token: string | undefined = process.env.LINE_CHANNEL_ACCESS_TOKEN, sealed: string = SEALED): CourseCommunity | null {
  try {
    const [version, payload] = sealed.split(".");
    if (version !== "v1" || !payload || !token || !token.trim()) return null;
    const raw = Buffer.from(payload, "base64url");
    const key = createHash("sha256").update("course-community-v1\n" + token.trim()).digest();
    const decipher = createDecipheriv("aes-256-gcm", key, raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const value = JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8")) as Record<string, unknown>;
    const url = typeof value.url === "string" ? value.url : "", password = typeof value.password === "string" ? value.password : "";
    // 只收 LINE 的連結；密碼可以是空的（社群沒設密碼），有的話只收一段沒有空白的英數符號，免得怪東西混進信裡。
    if (!/^https:\/\/line\.me\/[\w\-./?=&%]+$/.test(url) || !/^[\x21-\x7e]{0,32}$/.test(password)) return null;
    return { url, password };
  } catch {
    return null;
  }
}
