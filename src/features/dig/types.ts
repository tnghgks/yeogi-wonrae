import type { Shop } from "@/lib/shops/schema";
import type { DigPlan } from "./layout";
import type { DigStore } from "./store";

export type DigViewProps = {
  shop: Pick<Shop, "slug" | "name" | "openedOn">;
  plan: DigPlan;
  store: DigStore;
  reducedMotion: boolean;
  // 간판을 문지른 위치(0~1)
  onRub: (u: number, v: number) => void;
};
