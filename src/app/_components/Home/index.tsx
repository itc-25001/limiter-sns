"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Sidebar, { type Limit } from "../Sidebar";
import LikeButton from "../LikeButton";
import styles from "./index.module.css";

type Post = {
  id: number;
  name: string;
  isMine: boolean;
  text: string;
  imageUrl: string | null;
  replies: number;
  likes: number;
};

type SortOrder = "likes" | "newest";

const randInt = (min: number, max: number) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

// 画面を開く(更新する)たびに、適当な値を作る
function createLimit(): Limit {
  const postMax = randInt(1, 10);
  return {
    postMax,
    postRemaining: postMax,
    charMax: randInt(1, 10) * 10,
    postStamps: randInt(0, 4),
    charStamps: randInt(0, 4),
  };
}

export default function Home() {
  const [limit, setLimit] = useState<Limit | null>(null);
  const [isOpen, setIsOpen] = useState(false); // 投稿枠を開いているか
  const [text, setText] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[]>([
    {
      id: 0,
      name: "azuma",
      isMine: false,
      text: "今日、花火見た",
      imageUrl: null,
      replies: 0,
      likes: 3,
    },
  ]);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>("likes");
  const fileRef = useRef<HTMLInputElement>(null);
  const nextId = useRef(1);

  // サーバー側とブラウザ側で値がずれないよう、表示後に乱数を作る
  useEffect(() => {
    setLimit(createLimit());
  }, []);

  const charMax = limit?.charMax ?? 0;
  const canPost = limit !== null && limit.postRemaining > 0;
  const sortedPosts = [...posts].sort((a, b) =>
    sortOrder === "likes" ? b.likes - a.likes : b.id - a.id,
  );

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUrl(URL.createObjectURL(file));
    e.target.value = "";
  };

  const handlePost = () => {
    if (!limit || limit.postRemaining <= 0 || !text.trim()) return;

    setPosts((prev) => [
      {
        id: nextId.current++,
        name: "ゲスト",
        isMine: true,
        text: text.trim(),
        imageUrl,
        replies: 0,
        likes: 0,
      },
      ...prev,
    ]);
    setLimit({ ...limit, postRemaining: limit.postRemaining - 1 });
    setText("");
    setImageUrl(null);
    setIsOpen(false); // 投稿したら枠を閉じる
  };

  return (
    <div className={styles.layout}>
      <Sidebar limit={limit} />

      <main className={styles.main}>
        {/* タイムライン(ここだけスクロールする) */}
        <div className={styles.timelineArea}>
          <div className={styles.timelineHeader}>
            <h2 className={styles.timelineTitle}>タイムライン</h2>
            <select
              className={styles.sort}
              aria-label="タイムラインの並び順"
              value={sortOrder}
              onChange={(event) =>
                setSortOrder(event.target.value as SortOrder)
              }
            >
              <option value="likes">直近48時間・いいね順</option>
              <option value="newest">直近48時間・新着順</option>
            </select>
          </div>

          <ul className={styles.timeline}>
            {sortedPosts.map((post) => (
              <li key={post.id} className={styles.post}>
                <div className={styles.avatar} />
                <div className={styles.postBody}>
                  <div className={styles.postHeader}>
                    <p className={styles.name}>{post.name}</p>
                    {post.isMine && (
                      <button
                        type="button"
                        className={styles.deleteButton}
                        aria-label="自分の投稿を削除"
                        title="投稿を削除"
                        onClick={() => setDeleteTarget(post)}
                      >
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M3 6h18" />
                          <path d="M8 6V4h8v2" />
                          <path d="m19 6-1 14H6L5 6" />
                          <path d="M10 11v5M14 11v5" />
                        </svg>
                      </button>
                    )}
                  </div>
                  <p className={styles.postText}>{post.text}</p>
                  {post.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={post.imageUrl}
                      alt="投稿画像"
                      className={styles.postImage}
                    />
                  )}
                  <div className={styles.actions}>
                    <Link href="/reply" className={styles.replyLink}>
                      💬 {post.replies}
                    </Link>
                    <LikeButton count={post.likes} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {deleteTarget && (
          <div
            className={styles.deleteOverlay}
            onClick={() => setDeleteTarget(null)}
          >
            <section
              className={styles.deleteDialog}
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-title"
              onClick={(event) => event.stopPropagation()}
            >
              <h2 id="delete-title" className={styles.deleteTitle}>
                投稿を削除しますか？
              </h2>
              <p className={styles.deleteText}>削除した投稿は元に戻せません。</p>
              <div className={styles.deleteActions}>
                <button
                  type="button"
                  className={styles.deleteCancel}
                  onClick={() => setDeleteTarget(null)}
                >
                  キャンセル
                </button>
                <button
                  type="button"
                  className={styles.deleteConfirm}
                  onClick={() => {
                    setPosts((current) =>
                      current.filter((post) => post.id !== deleteTarget.id),
                    );
                    setDeleteTarget(null);
                  }}
                >
                  削除する
                </button>
              </div>
            </section>
          </div>
        )}

        {isOpen ? (
          /* 投稿枠(開いているとき) */
          <div className={styles.composerArea}>
            <div className={styles.closeRow}>
              <button
                type="button"
                className={styles.closeButton}
                onClick={() => setIsOpen(false)}
              >
                閉じる ×
              </button>
            </div>

            <section className={styles.composer}>
              <textarea
                className={styles.textarea}
                value={text}
                maxLength={charMax}
                disabled={!canPost}
                autoFocus
                onChange={(e) => setText(e.target.value)}
              />

              {imageUrl && (
                <div className={styles.preview}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt="添付画像"
                    className={styles.previewImg}
                  />
                  <button
                    type="button"
                    className={styles.removeImage}
                    onClick={() => setImageUrl(null)}
                  >
                    ×
                  </button>
                </div>
              )}

              <div className={styles.composerFooter}>
                <button
                  type="button"
                  className={styles.imageButton}
                  disabled={!canPost}
                  onClick={() => fileRef.current?.click()}
                >
                  <svg
                    width="36"
                    height="36"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3" y="4" width="18" height="16" rx="2" />
                    <circle cx="9" cy="10" r="1.5" />
                    <path d="m21 16-5-5-9 9" />
                  </svg>
                  画像追加
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleImage}
                />

                <span className={styles.counter}>
                  {text.length}/{charMax}文字
                </span>

                <button
                  type="button"
                  className={styles.postButton}
                  disabled={!canPost || !text.trim()}
                  onClick={handlePost}
                >
                  投稿する
                </button>
              </div>
            </section>
          </div>
        ) : canPost ? (
          /* 閉じているとき: 右下のボタン */
          <button
            type="button"
            className={styles.fab}
            onClick={() => setIsOpen(true)}
          >
            ＋ 新規投稿
          </button>
        ) : (
          /* 投稿回数を使い切ったとき */
          limit && (
            <p className={`${styles.notice} ${styles.noticeBar}`}>
              本日の投稿回数を使い切りました。閲覧のみ可能です。
            </p>
          )
        )}
      </main>
    </div>
  );
}
