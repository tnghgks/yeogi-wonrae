import type { Find } from "@/lib/shops/schema";
import { eraOf } from "./layout";
import styles from "./Sign.module.css";

export function Sign({ find }: { find: Pick<Find, "name" | "openedOn"> }) {
  return <h3 className={`${styles.sign} ${styles[eraOf(find.openedOn)]}`}>{find.name}</h3>;
}
