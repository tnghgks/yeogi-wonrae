import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "페이지를 찾을 수 없어요" };

export default function NotFound() {
  return (
    <div style={{ padding: "1rem" }}>
      <h1>여기엔 아무것도 묻혀 있지 않아요</h1>
      <p>주소가 바뀌었거나 아직 확인하지 못한 가게예요.</p>
      <Link href="/seoul-seongdong">성수 맛집 전체 보기</Link>
    </div>
  );
}
