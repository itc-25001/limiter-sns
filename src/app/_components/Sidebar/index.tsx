"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styles from "./index.module.css";

export type Limit = {
  postMax: number; // 1日に投稿できる回数
  postRemaining: number; // 残り投稿回数
  charMax: number; // 1投稿の最大文字数
  postStamps: number; // 投稿数のスタンプ(0〜5)
  charStamps: number; // 文字数のスタンプ(0〜5)
};

type Props = {
  limit?: Limit | null; // 渡さなければ発言制限・スタンプは表示しない
};

const STAMP_TOTAL = 5;

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

function StampRow({ label, count }: { label: string; count: number }) {
  return (
    <div className={styles.stampRow}>
      <span className={styles.stampLabel}>{label}</span>
      {Array.from({ length: STAMP_TOTAL }, (_, i) => (
        <span
          key={i}
          className={`${styles.dot} ${i < count ? styles.dotOn : ""}`}
        />
      ))}
    </div>
  );
}

export default function Sidebar({ limit }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);

  // ダイアログを開いている間は、Escキーで閉じられるようにする
  useEffect(() => {
    if (!confirmOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConfirmOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmOpen]);

  return (
    <aside className={styles.sidebar}>
      {/* 自分のアイコン(押すとプロフィール画面へ) */}
      <Link
        href="/profile"
        className={styles.avatarLink}
        aria-label="プロフィールを表示"
      >
        <span className={styles.avatar} />
      </Link>

      <nav className={styles.nav}>
        <Link
          href="/home"
          className={`${styles.item} ${
            pathname === "/home" ? styles.active : ""
          }`}
        >
          <Icon>
            <path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />
          </Icon>
          ホーム
        </Link>

        <Link
          href="/profile"
          className={`${styles.item} ${
            pathname === "/profile" ? styles.active : ""
          }`}
        >
          <Icon>
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
          </Icon>
          プロフィール
        </Link>

        <Link
          href="/search"
          className={`${styles.item} ${
            pathname === "/search" ? styles.active : ""
          }`}
        >
          <Icon>
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-5-5" />
          </Icon>
          検索
        </Link>

        {/* 押すと確認ダイアログを開く */}
        <button
          type="button"
          className={styles.item}
          onClick={() => setConfirmOpen(true)}
        >
          <Icon>
            <path d="M9 3H5a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h4" />
            <path d="m16 17 5-5-5-5" />
            <path d="M21 12H9" />
          </Icon>
          ログアウト
        </button>
      </nav>

      {limit && (
        <>
          <section className={styles.box}>
            <p className={styles.boxTitle}>本日の発言制限</p>
            <p className={styles.small}>残り投稿回数</p>
            <p className={styles.value}>
              {limit.postRemaining}/{limit.postMax}回
            </p>
            <p className={styles.small}>1投稿の最大文字数</p>
            <p className={styles.value}>{limit.charMax}文字</p>
          </section>

          <section className={styles.box}>
            <p className={styles.boxTitle}>スタンプ</p>
            <StampRow label="投稿数" count={limit.postStamps} />
            <StampRow label="文字数" count={limit.charStamps} />
          </section>
        </>
      )}

      {/* ログアウトの確認ダイアログ */}
      {confirmOpen && (
        <div className={styles.overlay} onClick={() => setConfirmOpen(false)}>
          <div
            className={styles.dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            onClick={(e) => e.stopPropagation()}
          >
            <p id="logout-title" className={styles.dialogTitle}>
              ログアウトしますか?
            </p>
            <p className={styles.dialogText}>
              ログアウトすると、ログイン画面に戻ります。
            </p>
            <div className={styles.dialogButtons}>
              <button
                type="button"
                className={styles.dialogCancel}
                autoFocus
                onClick={() => setConfirmOpen(false)}
              >
                キャンセル
              </button>
              <button
                type="button"
                className={styles.dialogOk}
                onClick={() => router.push("/login")}
              >
                ログアウト
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
