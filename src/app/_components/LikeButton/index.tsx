"use client";

import { useState } from "react";
import styles from "./index.module.css";

type Props = {
  count: number; // 表示するいいね数(initialLiked が true なら、自分の分を含む数)
  initialLiked?: boolean;
};

export default function LikeButton({ count, initialLiked = false }: Props) {
  const [liked, setLiked] = useState(initialLiked);

  // 自分のいいねを除いた数に、押している間だけ1を足す
  const base = initialLiked ? count - 1 : count;
  const shown = base + (liked ? 1 : 0);

  return (
    <button
      type="button"
      className={`${styles.button} ${liked ? styles.liked : ""}`}
      aria-pressed={liked}
      aria-label="いいね"
      onClick={() => setLiked(!liked)}
    >
      ♡ {shown}
    </button>
  );
}
