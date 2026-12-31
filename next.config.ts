import type { NextConfig } from "next";
import createMDX from "@next/mdx";

// 2026-12-31 vercel.app 備用網址整站轉到正式網域：那個網址的報名表本來就送不出去（API 只收正式網域），也避免搜尋引擎收到兩份。
// 只在正式版生效，預覽版不轉；API、驗證檔不轉。
const vercelAliasRedirect =
  process.env.VERCEL_ENV === "production"
    ? [
        {
          source: "/:path((?!api/|_next/|google[0-9a-f]+\\.html$).*)",
          has: [{ type: "host" as const, value: ".*\\.vercel\\.app" }],
          destination: "https://course.chaozhibai.ai/:path",
          permanent: true,
        },
      ]
    : [];

const nextConfig: NextConfig = {
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  async redirects() {
    return [...vercelAliasRedirect];
  },
};

const withMDX = createMDX({
  options: {
    remarkPlugins: [["remark-frontmatter", { type: "yaml", marker: "-" }], "remark-gfm"],
  },
});

export default withMDX(nextConfig);
