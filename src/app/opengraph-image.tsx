import { cardSize, shareCard } from "@/features/share/card";
import { featured } from "@/lib/shops/data";

export const alt = "능동미나리와 같은 주소에 있던 옛 음식점 간판";
export const size = cardSize;
export const contentType = "image/png";

export default function Image() {
  return shareCard(featured);
}
