"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div style={{ padding: "1rem" }}>
      <h1>화면을 불러오지 못했어요</h1>
      <p>잠시 뒤 다시 시도해 주세요.</p>
      <button type="button" onClick={() => retry()}>
        다시 시도
      </button>
    </div>
  );
}
