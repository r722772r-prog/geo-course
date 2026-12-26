"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { courseValue, startPixel, trackPixel } from "@/lib/meta-pixel";

// 全站一份，放在 layout。送兩種事件：每一頁的 PageView、進課程首頁的 ViewContent（看課程頁）。
// 「填表成功」和「點付款」在 CourseRegistration.tsx 裡送。
export default function MetaPixel() {
  const pathname = usePathname();
  const seen = useRef<string | null>(null);
  useEffect(() => {
    if (seen.current === pathname) return; // 同一頁不重複送
    seen.current = pathname;
    const fresh = startPixel(); // 第一次進站：啟動並送出 PageView
    if (!fresh) trackPixel("PageView"); // 站內換頁
    if (pathname === "/") trackPixel("ViewContent", courseValue);
  }, [pathname]);
  return null;
}
