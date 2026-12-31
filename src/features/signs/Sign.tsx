import type { CSSProperties } from "react";
import type { Find } from "@/lib/shops/schema";
import { ERAS, eraOf } from "./era";
import styles from "./Sign.module.css";

type Props = { find: Pick<Find, "name" | "openedOn">; dirty?: boolean; style?: CSSProperties };

export function Sign({ find, dirty = false, style }: Props) {
  const era = eraOf(find.openedOn);
  const { background, ink } = ERAS[era];
  return (
    <span
      className={`${styles.sign} ${styles[era]} ${dirty ? styles.dirty : ""}`}
      style={{ background, color: ink, ...style }}
    >
      {find.name}
    </span>
  );
}
