import type { Metadata } from "next";
import { Page } from "@/features/shell/Page";

export const metadata: Metadata = { title: "페이지를 찾을 수 없어요" };

export default function NotFound() {
  return (
    <Page link={{ href: "/seoul-seongdong", label: "성수" }}>
      <h1>여기엔 아무것도 묻혀 있지 않아요</h1>
      <p>주소가 바뀌었거나 아직 확인하지 못한 가게예요.</p>
    </Page>
  );
}
