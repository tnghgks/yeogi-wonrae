"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { digKey, foundIn } from "@/features/dig/machine";
import { Sign } from "@/features/signs/Sign";
import { periodOf, yearOf } from "@/lib/shops/labels";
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
      <ul className={styles.wall}>
        {signs.map(({ find, shop }) => (
          <li key={find.permitId} style={{ fontSize: sizeOf(find) }}>
            <Link href={shop.path} aria-label={`${find.name}, ${shop.name}에서 찾음`}>
              <Sign find={find} />
            </Link>
            <p>{periodOf(find)}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

// 오래 영업한 가게일수록 큰 간판
function sizeOf({ openedOn, closedOn }: Pick<Find, "openedOn" | "closedOn">) {
  const years = yearOf(closedOn) - yearOf(openedOn);
  return years > 20 ? "2.5rem" : years > 8 ? "1.875rem" : "1.375rem";
}

function readFound(shop: MuseumShop): string[] {
  try {
    return foundIn(localStorage.getItem(digKey(shop)));
  } catch {
    return [];
  }
}
