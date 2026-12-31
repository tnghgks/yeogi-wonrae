"use client";

import { type ReactNode, useEffect, useRef } from "react";

// 자바스크립트가 없으면 펼친 상태 유지, 있으면 파기 전 결과를 숨기려고 접음
export function Records({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current && location.hash !== "#records") ref.current.open = false;
  }, []);

  return (
    <details ref={ref} id="records" className={className} open>
      <summary>안 파고 기록만 보기</summary>
      {children}
    </details>
  );
}
