"use client";

import Link from "next/link";
import { useState } from "react";
import styles from "./ShopList.module.css";

export type ShopRow = {
  path: string;
  name: string;
  kinds: string[];
  findCount: number;
};

const plain = (text: string) => text.replace(/\s/g, "").toLowerCase();

export function ShopList({ rows, kinds }: { rows: ShopRow[]; kinds: string[] }) {
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<string | null>(null);
  const visible = rows.filter((r) => (!kind || r.kinds.includes(kind)) && plain(r.name).includes(plain(query)));

  return (
    <>
      <div className={`${styles.controls} needs-js`}>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="가게 이름"
          aria-label="가게 이름"
        />
        <div className={styles.kinds} role="group" aria-label="음식 종류">
          {[null, ...kinds].map((k) => (
            <button key={k ?? "all"} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>
              {k ?? "전체"}
            </button>
          ))}
        </div>
      </div>
      <p className={styles.empty} role="status">
        {visible.length === 0 && "찾는 가게가 아직 없어요."}
      </p>
      <ul className={styles.list}>
        {visible.map((r) => (
          <li key={r.path}>
            <Link href={r.path} prefetch={false}>
              {r.name}
              {r.findCount > 0 && <span>간판 {r.findCount}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
