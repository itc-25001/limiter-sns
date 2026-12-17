"use client";

import { useState } from "react";
import Link from "next/link";
import Sidebar, { type Limit } from "../Sidebar";
import LikeButton from "../LikeButton";
import styles from "./index.module.css";
import { useParams } from "next/navigation";

type Tab = "posts" | "replies" | "likes";

export type ProfileUser = {
  name: string;
  follow: number;
  followers: number;
};

// 自分のプロフィール(サンプル)
const ME: ProfileUser = {
  name: "山田太朗",
  follow: 117,
  followers: 193,
};

// 画面上の投稿はすべてサンプル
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
    replyTo: "佐藤隆",
    text: "すごい",
    time: "2時間",
    replies: 0,
    likes: 3,
  },
  {
    id: 1,
    replyTo: "佐藤隆",
    text: "また行こう",
    time: "20時間",
    replies: 1,
    likes: 1,
  },
  {
    id: 2,
    replyTo: "吉田明",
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
    userId: 3,
    name: "佐藤隆",
    text: "サスペンスものの映画を見てきた",
    time: "3時間前",
    replies: 0,
    likes: 4,
    hasImage: false,
  },
  {
    id: 1,
    userId: 2,
    name: "山田三朗",
    text: "曇り",
    time: "2日前",
    replies: 0,
    likes: 1,
    hasImage: true,
  },
];

// 発言制限・スタンプ表示用のサンプル値
const SAMPLE_LIMIT: Limit = {
  postMax: 5,
  postRemaining: 3,
  charMax: 30,
  postStamps: 1,
  charStamps: 2,
};

type PostItemProps = {
  name: string;
  meta: string;
  replyTo?: string;
  text: string;
  hasImage?: boolean;
  replies: number;
  likes: number;
  liked?: boolean;
  avatarHref?: string;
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
  avatarHref,
  replyHref = "/reply",
}: PostItemProps) {
  return (
    <li className={styles.post}>
      {avatarHref ? (
        <Link
          href={avatarHref}
          className={styles.postAvatarLink}
          aria-label={`${name}のプロフィールを表示`}
        >
          <div className={styles.postAvatar} />
        </Link>
      ) : (
        <div className={styles.postAvatar} />
      )}
      <div className={styles.postBody}>
        <p className={styles.postHeader}>
          <span className={styles.postName}>{name}</span>
          <span className={styles.postMeta}>{meta}</span>
        </p>
        {replyTo && (
          <p className={styles.replyTo}>
            返信先: <span className={styles.replyTarget}>{replyTo}</span>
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

type Props = {
  user?: ProfileUser; // 表示するユーザー(省略すると自分)
  isMe?: boolean; // 自分のプロフィールか(false なら編集ボタンを出さない)
  initialTab?: Tab;
  backHref?: string;
};

export default function Profile({
  user = ME,
  isMe = true,
  initialTab = "posts",
  backHref = "/search",
}: Props) {
  const [tab, setTab] = useState<Tab>(initialTab);

  const { id } = useParams<{ id?: string }>();
  // 相手のプロフィール(/user/番号)なら、一覧もその人のURLにする
  const basePath = !isMe && id ? `/user/${id}` : "/profile";

  const tabClass = (name: Tab) =>
    `${styles.tab} ${tab === name ? styles.tabActive : ""}`;

  return (
    <div className={styles.layout}>
      <Sidebar limit={SAMPLE_LIMIT} />

      <main className={styles.main}>
        <section
          className={`${styles.header} ${!isMe ? styles.headerOther : ""}`}
        >
          {!isMe && (
            <Link
              href={backHref}
              className={styles.back}
              aria-label="前の画面に戻る"
            >
              &lt;
            </Link>
          )}
          {isMe && (
            <Link href="/profile/edit" className={styles.editButton}>
              プロフィールを編集
            </Link>
          )}

          <div className={styles.profileRow}>
            <div className={styles.avatar} />
            <div className={styles.profileInfo}>
              <h1 className={styles.userName}>{user.name}</h1>
              <div className={styles.stats}>
                <Link href={`${basePath}/follow`} className={styles.stat}>
                  <span className={styles.statLabel}>フォロー</span>
                  <span className={styles.statValue}>{user.follow}</span>
                </Link>
                <Link href={`${basePath}/followers`} className={styles.stat}>
                  <span className={styles.statLabel}>フォロワー</span>
                  <span className={styles.statValue}>{user.followers}</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <nav className={styles.tabs}>
          <button
            type="button"
            className={tabClass("posts")}
            onClick={() => setTab("posts")}
          >
            投稿
          </button>
          <button
            type="button"
            className={tabClass("replies")}
            onClick={() => setTab("replies")}
          >
            返信
          </button>
          <button
            type="button"
            className={tabClass("likes")}
            aria-label="いいね"
            onClick={() => setTab("likes")}
          >
            ♡
          </button>
        </nav>

        {/* タブを切り替えても♡の状態が消えないよう、3つとも描画して表示だけ切り替える */}
        <ul className={styles.list} hidden={tab !== "posts"}>
          {POSTS.map((post) => (
            <PostItem
              key={post.id}
              name={user.name}
              meta={post.time}
              text={post.text}
              replies={post.replies}
              likes={post.likes}
              replyHref={`/reply?returnTo=${encodeURIComponent(`${basePath}?tab=posts`)}`}
            />
          ))}
        </ul>

        <ul className={styles.list} hidden={tab !== "replies"}>
          {REPLIES.map((reply) => (
            <PostItem
              key={reply.id}
              name={user.name}
              meta={reply.time}
              replyTo={reply.replyTo}
              text={reply.text}
              replies={reply.replies}
              likes={reply.likes}
              replyHref={`/reply?returnTo=${encodeURIComponent(`${basePath}?tab=replies`)}`}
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
              avatarHref={`/user/${post.userId}?returnTo=likes`}
              replyHref={`/reply?returnTo=${encodeURIComponent(`${basePath}?tab=likes`)}`}
            />
          ))}
        </ul>
      </main>
    </div>
  );
}
