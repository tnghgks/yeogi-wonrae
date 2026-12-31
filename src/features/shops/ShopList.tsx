"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "./ShopList.module.css";

export type ShopRow = {
  path: string;
  name: string;
  kinds: string[];
  pickCount: number;
  find: { name: string; year: number } | null;
  findCount: number;
};

export function ShopList({ rows, kinds }: { rows: ShopRow[]; kinds: string[] }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<string | null>(null);
  const needle = query.replace(/\s/g, "").toLowerCase();
  const visible = rows.filter(
    (r) =>
      (!kind || r.kinds.includes(kind)) && r.name.replace(/\s/g, "").toLowerCase().includes(needle),
  );

  return (
    <>
      <div className={`${styles.controls} needs-js`}>
        <label className={styles.search}>
          <span>가게 이름</span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <div className={styles.kinds} role="group" aria-label="음식 종류">
          {[null, ...kinds].map((k) => (
            <button key={k ?? "all"} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {k ?? "전체"}
            </button>
          ))}
        </div>
      </div>
      <p className={styles.count} role="status">
        {visible.length > 0 ? `${visible.length}곳` : "찾는 가게가 아직 없어요. 다른 이름으로 찾아보세요."}
      </p>
      <ul className={styles.list}>
        {visible.map((r) => (
          <li key={r.path}>
            <Link href={r.path} prefetch={false}>
              <strong>{r.name}</strong>
              <span>
                {r.find ? `${r.find.year}년까지 ${r.find.name}` : "옛 음식점 기록 없음"}
                {r.findCount > 1 && ` 외 ${r.findCount - 1}곳`}
              </span>
              <span className={styles.picks}>AI {r.pickCount}곳 추천</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
