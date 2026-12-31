"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { digKey, foundIn } from "@/features/dig/machine";
import type { SignSpec } from "@/features/signs/design";
import { Sign } from "@/features/signs/Sign";
import { periodOf } from "@/lib/shops/labels";
import type { Find } from "@/lib/shops/schema";
import { arrange, collect, type FoundSign, type Order, ORDERS } from "./collect";
import styles from "./Museum.module.css";

const ORDER_KEY = "yeogi:museum-order";

export type MuseumShop = {
  region: string;
  slug: string;
  name: string;
  path: string;
  finds: { find: Pick<Find, "name" | "openedOn" | "closedOn" | "kind">; sign: SignSpec }[];
};

export function Museum({ shops, listPath }: { shops: MuseumShop[]; listPath: string }) {
  const [signs, setSigns] = useState<FoundSign[] | null>(null);
  const [order, setOrder] = useState<Order>("연도순");

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- 브라우저 저장소에서만 읽을 수 있는 값 */
    setSigns(collect(shops, (shop) => foundIn(read(digKey(shop)))));
    setOrder(ORDERS.find((o) => o === read(ORDER_KEY)) ?? "연도순");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [shops]);

  const groups = useMemo(() => arrange(signs ?? [], order), [signs, order]);

  if (!signs) {
    return (
      <>
        <h1>박물관</h1>
        <noscript>
          <p>간판을 모으려면 자바스크립트를 켜 주세요.</p>
        </noscript>
      </>
    );
  }
  if (signs.length === 0) {
    return (
      <>
        <h1>아직 찾은 간판이 없어요</h1>
        <Link href={listPath}>파 볼 맛집 고르기</Link>
      </>
    );
  }
  return (
    <>
      <h1>찾은 간판 {signs.length}</h1>
      {signs.length > 1 && (
        <div className={styles.orders} role="group" aria-label="정렬">
          {ORDERS.map((o) => (
            <button
              key={o}
              type="button"
              aria-pressed={o === order}
              onClick={() => {
                setOrder(o);
                write(ORDER_KEY, o);
              }}
            >
              {o}
            </button>
          ))}
        </div>
      )}
      {groups.map(([title, list]) => (
        <section key={title} className={styles.group}>
          <h2>{title}</h2>
          <ul className={styles.wall}>
            {list.map(({ find, sign, shop }) => (
              <li key={sign.id}>
                <Link href={shop.path} aria-label={`${find.name}, ${periodOf(find)}, ${shop.name}에서 찾음`}>
                  <Sign spec={sign} />
                </Link>
                <p>{periodOf(find)}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // 저장이 막혀도 정렬은 동작
  }
}
