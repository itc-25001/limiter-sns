"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Sidebar from "../Sidebar";
import { SAMPLE_LIMIT } from "../Sidebar/sampleLimit";
import LikeButton from "../LikeButton";
import styles from "./index.module.css";
import Link from "next/link";

type Tab = "posts" | "replies" | "likes";

// 画面上のユーザー・投稿はすべてサンプル
const USER = {
  name: "山田太朗",
  handle: "taro_yamada",
  follow: 117,
  followers: 193,
};

const POSTS = [
  { id: 0, text: "今日焼肉食べた", time: "2時間", replies: 0, likes: 7 },
  {
    id: 1,
    text: "友達と花火を見に行ってきた。屋台も色々売ってて面白かったし、来年も同じメンバーで見たい",
    time: "20時間",
    replies: 1,
    likes: 10,
  },
  { id: 2, text: "猛暑", time: "2日", replies: 0, likes: 3 },
];

const REPLIES = [
  {
    id: 0,
    replyTo: "takashi_sato",
    text: "すごい",
    time: "2時間",
    replies: 0,
    likes: 3,
  },
  {
    id: 1,
    replyTo: "takashi_sato",
    text: "また行こう",
    time: "20時間",
    replies: 1,
    likes: 1,
  },
  {
    id: 2,
    replyTo: "akira_yosida",
    text: "へ〜",
    time: "2日",
    replies: 0,
    likes: 2,
  },
];

// いいね数には、自分のいいねを含む
const LIKED_POSTS = [
  {
    id: 0,
    name: "佐藤隆",
    text: "サスペンスものの映画を見てきた",
    time: "3時間前",
    replies: 0,
    likes: 4,
    hasImage: false,
  },
  {
    id: 1,
    name: "山田三朗",
    text: "曇り",
    time: "2日前",
    replies: 0,
    likes: 1,
    hasImage: true,
  },
];

type PostItemProps = {
  name: string;
  meta: string;
  replyTo?: string;
  text: string;
  hasImage?: boolean;
  replies: number;
  likes: number;
  liked?: boolean;
  replyHref?: string;
};

function PostItem({
  name,
  meta,
  replyTo,
  text,
  hasImage,
  replies,
  likes,
  liked,
  replyHref = "/reply",
}: PostItemProps) {
  return (
    <li className={styles.post}>
      <div className={styles.postAvatar} />
      <div className={styles.postBody}>
        <p className={styles.postHeader}>
          <span className={styles.postName}>{name}</span>
          <span className={styles.postMeta}>{meta}</span>
        </p>
        {replyTo && (
          <p className={styles.replyTo}>
            返信先: <span className={styles.replyTarget}>@{replyTo}</span>
          </p>
        )}
        <p className={styles.postText}>{text}</p>
        {hasImage && <div className={styles.postImage} />}
        <div className={styles.actions}>
          <Link href={replyHref} className={styles.replyLink}>
            💬 {replies}
          </Link>
          <LikeButton count={likes} initialLiked={liked} />
        </div>
      </div>
    </li>
  );
}

function ProfileContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const tab: Tab =
    tabParam === "replies" || tabParam === "likes" ? tabParam : "posts";

  const handleTabChange = (nextTab: Tab) => {
    const url = nextTab === "posts" ? "/profile" : `/profile?tab=${nextTab}`;
    window.history.replaceState(null, "", url);
  };

  const tabClass = (name: Tab) =>
    `${styles.tab} ${tab === name ? styles.tabActive : ""}`;

  return (
    <div className={styles.layout}>
      <Sidebar limit={SAMPLE_LIMIT} />

      <main className={styles.main}>
        <section className={styles.header}>
          <Link href="/profile/edit" className={styles.editButton}>
            プロフィールを編集
          </Link>

          <div className={styles.profileRow}>
            <div className={styles.avatar} />
            <div className={styles.profileInfo}>
              <h1 className={styles.userName}>{USER.name}</h1>
              <div className={styles.stats}>
                <Link href="/profile/follow" className={styles.stat}>
                  <span className={styles.statLabel}>フォロー</span>
                  <span className={styles.statValue}>{USER.follow}</span>
                </Link>
                <Link href="/profile/followers" className={styles.stat}>
                  <span className={styles.statLabel}>フォロワー</span>
                  <span className={styles.statValue}>{USER.followers}</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <nav className={styles.tabs}>
          <button
            type="button"
            className={tabClass("posts")}
            onClick={() => handleTabChange("posts")}
          >
            投稿
          </button>
          <button
            type="button"
            className={tabClass("replies")}
            onClick={() => handleTabChange("replies")}
          >
            返信
          </button>
          <button
            type="button"
            className={tabClass("likes")}
            aria-label="いいね"
            onClick={() => handleTabChange("likes")}
          >
            ♡
          </button>
        </nav>

        {/* タブを切り替えても♡の状態が消えないよう、3つとも描画して表示だけ切り替える */}
        <ul className={styles.list} hidden={tab !== "posts"}>
          {POSTS.map((post) => (
            <PostItem
              key={post.id}
              name={USER.name}
              meta={`@${USER.handle} ・ ${post.time}`}
              text={post.text}
              replies={post.replies}
              likes={post.likes}
            />
          ))}
        </ul>

        <ul className={styles.list} hidden={tab !== "replies"}>
          {REPLIES.map((reply) => (
            <PostItem
              key={reply.id}
              name={USER.name}
              meta={`@${USER.handle} ・ ${reply.time}`}
              replyTo={reply.replyTo}
              text={reply.text}
              replies={reply.replies}
              likes={reply.likes}
              replyHref="/reply?from=replies"
            />
          ))}
        </ul>

        <ul className={styles.list} hidden={tab !== "likes"}>
          {LIKED_POSTS.map((post) => (
            <PostItem
              key={post.id}
              name={post.name}
              meta={post.time}
              text={post.text}
              hasImage={post.hasImage}
              replies={post.replies}
              likes={post.likes}
              liked
              replyHref="/reply?from=likes"
            />
          ))}
        </ul>
      </main>
    </div>
  );
}

export default function Profile() {
  return (
    <Suspense fallback={null}>
      <ProfileContent />
    </Suspense>
  );
}
