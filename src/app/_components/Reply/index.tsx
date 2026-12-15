"use client";

import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Sidebar, { type Limit } from "../Sidebar";
import styles from "./index.module.css";
import LikeButton from "../LikeButton";

type ReplyItem = {
  id: number;
  parentId: number | null;
  name: string;
  replyTo: string;
  text: string;
  likes: number;
};

type ReplyTarget = {
  name: string;
  replyId: number | null;
};

// 画面上のやり取りはサンプル
const ORIGINAL = {
  name: "加藤敬",
  text: "家購入",
  likes: 3,
  postedAt: "2027/3/24 19:43に投稿",
};

const INITIAL_REPLIES: ReplyItem[] = [
  {
    id: 0,
    parentId: null,
    name: "加藤高明",
    replyTo: "加藤敬",
    text: "おめでとう",
    likes: 3,
  },
];

// デザインに合わせたサンプルの発言制限
const INITIAL_LIMIT: Limit = {
  postMax: 5,
  postRemaining: 3,
  charMax: 30,
  postStamps: 1,
  charStamps: 2,
};

function ReplyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inputRef = useRef<HTMLInputElement>(null);
  const [limit, setLimit] = useState<Limit>(INITIAL_LIMIT);
  const [replies, setReplies] = useState<ReplyItem[]>(INITIAL_REPLIES);
  const [replyTarget, setReplyTarget] = useState<ReplyTarget>({
    name: ORIGINAL.name,
    replyId: null,
  });
  const [text, setText] = useState("");

  const selectReplyTarget = (target: ReplyTarget) => {
    setReplyTarget(target);
    inputRef.current?.focus();
  };

  const handleBack = () => {
    const from = searchParams.get("from");
    const fallbackPath =
      from === "replies" || from === "likes" ? `/profile?tab=${from}` : "/home";

    // 履歴があれば直前の画面に戻り、直接開いた場合などは遷移元に応じた画面へ
    if (window.history.length > 1) {
      router.back();
    } else {
      router.push(fallbackPath);
    }
  };

  const canSend = limit.postRemaining > 0 && text.trim() !== "";

  const handleSend = () => {
    if (!canSend) return;

    setReplies((prev) => [
      ...prev,
      {
        id: prev.length,
        parentId: replyTarget.replyId,
        name: "ゲスト",
        replyTo: replyTarget.name,
        text: text.trim(),
        likes: 0,
      },
    ]);
    // 返信も投稿回数に加算
    setLimit({ ...limit, postRemaining: limit.postRemaining - 1 });
    setText("");
    setReplyTarget({ name: ORIGINAL.name, replyId: null });
  };

  const handleCancel = () => {
    setText("");
    setReplyTarget({ name: ORIGINAL.name, replyId: null });
  };

  return (
    <div className={styles.layout}>
      <Sidebar limit={limit} />

      <main className={styles.main}>
        <header className={styles.header}>
          <button
            type="button"
            className={styles.back}
            aria-label="前の画面に戻る"
            onClick={handleBack}
          >
            &lt;
          </button>
          <h1 className={styles.title}>加藤系</h1>
        </header>

        <ul className={styles.list}>
          {/* 元の投稿 */}
          <li className={styles.post}>
            <div className={styles.avatar} />
            <div className={styles.body}>
              <p className={styles.name}>{ORIGINAL.name}</p>
              <p className={styles.text}>{ORIGINAL.text}</p>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.replyButton}
                  aria-label={`${ORIGINAL.name}に返信する`}
                  onClick={() =>
                    selectReplyTarget({ name: ORIGINAL.name, replyId: null })
                  }
                >
                  💬 {replies.length}
                </button>
                <LikeButton count={ORIGINAL.likes} />
              </div>
              <p className={styles.date}>{ORIGINAL.postedAt}</p>
            </div>
          </li>

          {/* 返信 */}
          {replies.map((reply) => {
            const replyCount = replies.filter(
              (item) => item.parentId === reply.id,
            ).length;
            const isSelected = replyTarget.replyId === reply.id;

            return (
              <li key={reply.id} className={styles.post}>
                <div className={styles.avatar} />
                <div className={styles.body}>
                  <p className={styles.name}>{reply.name}</p>
                  <p className={styles.anchor}>&gt;&gt;{reply.replyTo}</p>
                  <p className={styles.text}>{reply.text}</p>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={`${styles.replyButton} ${
                        isSelected ? styles.replyButtonActive : ""
                      }`}
                      aria-label={`${reply.name}に返信する`}
                      aria-pressed={isSelected}
                      onClick={() =>
                        selectReplyTarget({
                          name: reply.name,
                          replyId: reply.id,
                        })
                      }
                    >
                      💬 {replyCount}
                    </button>
                    <LikeButton count={reply.likes} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {/* 返信フォーム(画面の下に固定) */}
        <section className={styles.form}>
          <div className={styles.formHeader}>
            <p className={styles.anchor}>&gt;&gt;{replyTarget.name}</p>
            {replyTarget.replyId !== null && (
              <button
                type="button"
                className={styles.resetTarget}
                onClick={() =>
                  setReplyTarget({ name: ORIGINAL.name, replyId: null })
                }
              >
                元の投稿に戻す
              </button>
            )}
          </div>
          <input
            ref={inputRef}
            type="text"
            className={styles.input}
            value={text}
            placeholder={`${replyTarget.name}へ返信`}
            maxLength={limit.charMax}
            disabled={limit.postRemaining <= 0}
            onChange={(e) => setText(e.target.value)}
          />
          <div className={styles.buttons}>
            <button
              type="button"
              className={styles.send}
              disabled={!canSend}
              onClick={handleSend}
            >
              送信
            </button>
            <button
              type="button"
              className={styles.cancel}
              onClick={handleCancel}
            >
              キャンセル
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

export default function Reply() {
  return (
    <Suspense fallback={null}>
      <ReplyContent />
    </Suspense>
  );
}
