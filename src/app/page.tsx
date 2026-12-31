import type { Metadata } from "next";
import { DigPage } from "@/features/dig/DigPage";
import { featured } from "@/lib/shops/data";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return <DigPage shop={featured} heading="AI가 추천한 맛집, 여기 원래 뭐였지?" />;
}
