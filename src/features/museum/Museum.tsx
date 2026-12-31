"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { digKey, foundIn } from "@/features/dig/machine";
import { Sign } from "@/features/strata/Sign";
import { duration, periodOf } from "@/lib/shops/labels";
import type { Find } from "@/lib/shops/schema";
import { collect } from "./collect";
import styles from "./Museum.module.css";

export type MuseumShop = {
  region: string;
  slug: string;
  name: string;
  path: string;
  finds: Pick<Find, "permitId" | "name" | "openedOn" | "closedOn">[];
};

export function Museum({ shops, listPath }: { shops: MuseumShop[]; listPath: string }) {
  const [signs, setSigns] = useState<ReturnType<typeof collect> | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 브라우저 저장소에서만 읽을 수 있는 값
    setSigns(collect(shops, readFound));
  }, [shops]);

  return (
    <>
      <div className={styles.intro}>
        <h1>내 박물관</h1>
        <noscript>
          <p>간판을 모으려면 자바스크립트를 켜 주세요.</p>
        </noscript>
        {signs && (
          <p>
            {signs.length > 0
              ? `옛 간판을 ${signs.length}개 모았어요. 이 브라우저에만 저장돼요.`
              : "아직 파낸 간판이 없어요. 맛집 앞을 파서 첫 간판을 걸어 보세요."}
          </p>
        )}
      </div>
      {signs && signs.length > 0 && (
        <ul className={styles.wall}>
          {signs.map(({ find, shop }) => (
            <li key={find.permitId}>
              <Sign find={find} />
              <p>
                {periodOf(find)}, {duration(find.openedOn, find.closedOn)}
                <br />
                <Link href={shop.path}>{shop.name}</Link>에서 찾음
              </p>
            </li>
          ))}
        </ul>
      )}
      <Link href={listPath} className={styles.go}>
        파 볼 맛집 고르기
      </Link>
    </>
  );
}

function readFound(shop: MuseumShop): string[] {
  try {
    return foundIn(localStorage.getItem(digKey(shop)));
  } catch {
    return [];
  }
}
