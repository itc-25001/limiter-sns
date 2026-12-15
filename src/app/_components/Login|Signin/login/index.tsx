"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import styles from "./index.module.css";

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // 未入力(空白だけも含む)ならエラー
    if (!email.trim() || !password.trim()) {
      setError("すべての項目を入力してください");
      return;
    }

    setError("");
    router.push("/home");
  };

  return (
    <main className={styles.wrapper}>
      <form className={styles.card} onSubmit={handleSubmit} noValidate>
        <h1 className={styles.title}>Limiter SNS</h1>

        <label className={styles.label} htmlFor="email">
          メールアドレス
        </label>
        <input
          id="email"
          type="email"
          className={styles.input}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <label className={styles.label} htmlFor="password">
          パスワード
        </label>
        <input
          id="password"
          type="password"
          className={styles.input}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && <p className={styles.error}>{error}</p>}

        <button type="submit" className={styles.button}>
          ログイン
        </button>

        <Link href="/" className={styles.link}>
          新規登録はこちら
        </Link>
      </form>
    </main>
  );
}
