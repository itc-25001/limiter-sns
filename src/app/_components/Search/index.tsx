"use client";

import { useState } from "react";
import Link from "next/link";
import Sidebar, { type Limit } from "../Sidebar";
import styles from "./index.module.css";

type Account = {
  id: number;
  name: string;
  follow: number;
  followers: number;
};

// 画面上のアカウントはサンプル(デザインの並び順)
const ACCOUNTS: Account[] = [
  { id: 0, name: "山田太朗", follow: 117, followers: 193 },
  { id: 1, name: "山田次郎", follow: 117, followers: 141 },
  { id: 2, name: "山田三朗", follow: 106, followers: 548 },
  { id: 3, name: "佐藤隆", follow: 65, followers: 204 },
  { id: 4, name: "吉田明", follow: 407, followers: 85 },
  { id: 5, name: "田中実", follow: 0, followers: 5 },
  { id: 6, name: "加藤敬", follow: 184, followers: 281 },
  { id: 7, name: "大城太朗", follow: 117, followers: 1930 },
];

// 発言制限・スタンプ表示用のサンプル値
const SAMPLE_LIMIT: Limit = {
  postMax: 5,
  postRemaining: 3,
  charMax: 30,
  postStamps: 1,
  charStamps: 2,
};

// 全角・半角や大文字・小文字の違いを無視して比較する
const normalize = (s: string) => s.normalize("NFKC").toLowerCase();

export default function Search() {
  const [query, setQuery] = useState("");

  const keyword = normalize(query.trim());
  // 部分一致。未入力のときは全件表示
  const results = ACCOUNTS.filter((account) =>
    normalize(account.name).includes(keyword),
  );

  return (
    <div className={styles.layout}>
      <Sidebar limit={SAMPLE_LIMIT} />

      <main className={styles.main}>
        <div className={styles.searchBar}>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-5-5" />
          </svg>
          <input
            type="text"
            className={styles.input}
            placeholder="アカウント名を検索"
            aria-label="アカウント名を検索"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {results.length > 0 ? (
          <ul className={styles.grid}>
            {results.map((account) => (
              <li key={account.id}>
                <Link href={`/user/${account.id}`} className={styles.card}>
                  <div className={styles.avatar} />
                  <div className={styles.info}>
                    <p className={styles.name}>{account.name}</p>
                    <div className={styles.stats}>
                      <div className={styles.stat}>
                        <span className={styles.statLabel}>フォロー</span>
                        <span className={styles.statValue}>
                          {account.follow}
                        </span>
                      </div>
                      <div className={styles.stat}>
                        <span className={styles.statLabel}>フォロワー</span>
                        <span className={styles.statValue}>
                          {account.followers}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.empty}>アカウントが見つかりませんでした</p>
        )}
      </main>
    </div>
  );
}
