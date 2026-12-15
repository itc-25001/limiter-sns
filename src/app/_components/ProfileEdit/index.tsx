"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar, { type Limit } from "../Sidebar";
import styles from "./index.module.css";

// 発言制限・スタンプ表示用のサンプル値
const SAMPLE_LIMIT: Limit = {
  postMax: 5,
  postRemaining: 3,
  charMax: 30,
  postStamps: 1,
  charStamps: 2,
};

export default function ProfileEdit() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [iconUrl, setIconUrl] = useState<string | null>(null);
  const [name, setName] = useState("山田太朗");

  const handleImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (iconUrl) URL.revokeObjectURL(iconUrl);
    setIconUrl(URL.createObjectURL(file));
    e.target.value = "";
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // 変更内容は今のところ保存せず、プロフィール画面に戻るだけ
    router.push("/profile");
  };

  return (
    <div className={styles.layout}>
      <Sidebar limit={SAMPLE_LIMIT} />

      <main className={styles.main}>
        <header className={styles.header}>
          <h1 className={styles.title}>プロフィールを編集</h1>
        </header>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.fields}>
            <h2 className={styles.sectionTitle}>アイコン</h2>
            <div className={styles.iconRow}>
              <button
                type="button"
                className={styles.iconButton}
                aria-label="アイコンの画像を選択"
                onClick={() => fileRef.current?.click()}
              >
                {iconUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={iconUrl} alt="" className={styles.iconImg} />
                )}
              </button>
              <span className={styles.iconHint}>
                丸い部分を押して画像を選択
              </span>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleImage}
              />
            </div>

            <label className={styles.label} htmlFor="name">
              名前
            </label>
            <input
              id="name"
              type="text"
              className={styles.input}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className={styles.footer}>
            <button type="submit" className={styles.submit}>
              編集
            </button>
            <button
              type="button"
              className={styles.cancel}
              onClick={() => router.push("/profile")}
            >
              キャンセル
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
