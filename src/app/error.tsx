"use client";

import { Page } from "@/features/shell/Page";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <Page link={{ href: "/seoul-seongdong", label: "성수" }}>
      <h1>화면을 불러오지 못했어요</h1>
      <p>잠시 뒤 다시 시도해 주세요.</p>
      <button type="button" onClick={() => retry()}>
        다시 시도
      </button>
    </Page>
  );
}
