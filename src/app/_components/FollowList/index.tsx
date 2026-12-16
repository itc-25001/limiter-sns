"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Sidebar from "../Sidebar";
import { SAMPLE_LIMIT } from "../Sidebar/sampleLimit";
import styles from "./index.module.css";

type Account = {
  id: number;
  name: string;
  following: boolean; // 自分がフォローしているか(最初の状態)
};

// 画面上のアカウントはすべてサンプル
const FOLLOWING: Account[] = [
  { id: 0, name: "山田次郎", following: true },
  { id: 1, name: "山田三郎", following: true },
  { id: 2, name: "山田四郎", following: true },
  { id: 3, name: "山田五郎", following: true },
  { id: 4, name: "山田六郎", following: true },
];

const FOLLOWERS: Account[] = [
  { id: 0, name: "山田三朗", following: true },
  { id: 1, name: "佐藤隆", following: false },
  { id: 2, name: "吉田明", following: false },
  { id: 3, name: "加藤敬", following: true },
  { id: 4, name: "田中実", following: false },
  { id: 5, name: "大城太朗", following: true },
];

type Props = {
  type: "following" | "followers";
};

function Row({ account }: { account: Account }) {
  const [following, setFollowing] = useState(account.following);

  return (
    <li className={styles.row}>
      <div className={styles.avatar} />
      <p className={styles.name}>{account.name}</p>
      <button
        type="button"
        className={`${styles.button} ${
          following ? styles.buttonOn : styles.buttonOff
        }`}
        aria-pressed={following}
        onClick={() => setFollowing(!following)}
      >
        {following ? "フォロー中" : "フォローする"}
      </button>
    </li>
  );
}

export default function FollowList({ type }: Props) {
  // /user/(番号)/follow のときだけ番号が入る。自分の一覧(/profile/follow)では undefined
  const { id } = useParams<{ id?: string }>();
  const backHref = id ? `/user/${id}` : "/profile";

  const isFollowing = type === "following";
  const accounts = isFollowing ? FOLLOWING : FOLLOWERS;
  const title = isFollowing ? "フォロー 一覧" : "フォロワー 一覧";

  return (
    <div className={styles.layout}>
      <Sidebar limit={SAMPLE_LIMIT} />

      <main className={styles.main}>
        <header className={styles.header}>
          <Link
            href={backHref}
            className={styles.back}
            aria-label="プロフィールに戻る"
          >
            &lt;
          </Link>
          <h1 className={styles.title}>{title}</h1>
        </header>

        <ul className={styles.list}>
          {accounts.map((account) => (
            <Row key={account.id} account={account} />
          ))}
        </ul>
      </main>
    </div>
  );
}
