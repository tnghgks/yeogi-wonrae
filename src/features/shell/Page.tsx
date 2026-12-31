import Link from "next/link";
import type { ReactNode } from "react";
import { SITE_NAME } from "@/lib/site";
import styles from "./Page.module.css";

type Props = { link: { href: string; label: string }; dark?: boolean; children: ReactNode };

// 파기 화면을 뺀 나머지 페이지의 공통 틀
export function Page({ link, dark = false, children }: Props) {
  return (
    <div className={styles.page} data-dark={dark}>
      <nav className={styles.nav}>
        <Link href="/">{SITE_NAME}</Link>
        <Link href={link.href}>{link.label}</Link>
      </nav>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>
        <Link href="/about">기록을 읽는 법</Link>
      </footer>
    </div>
  );
}
