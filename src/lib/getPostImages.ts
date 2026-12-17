import { createClient } from "@/lib/supabase/server";

type Post = {
  post_id: number;
  icon_path: string | null;
};

type PostMedia = {
  post_id: number;
  media_path: string;
};

export async function getPostImages<T extends Post>(posts: T[]) {
  const supabase = await createClient();

  // 投稿が存在しない場合
  if (posts.length === 0) {
    return [];
  }

  // 投稿ID一覧を取得
  const postIds = posts.map((post) => post.post_id);

  // 投稿画像の保存先を一括取得
  const { data, error } = await supabase
    .from("post_media")
    .select("post_id, media_path")
    .in("post_id", postIds);

  if (error) {
    console.error(error);
    throw new Error("投稿画像の取得に失敗しました");
  }

  const mediaList = (data ?? []) as PostMedia[];

  // 投稿画像のパス一覧
  const mediaPaths = [...new Set(mediaList.map((media) => media.media_path))];

  // アイコンのパス一覧
  const iconPaths = [
    ...new Set(
      posts
        .map((post) => post.icon_path)
        .filter((path): path is string => Boolean(path)),
    ),
  ];

  const mediaUrls = new Map<string, string>();
  const iconUrls = new Map<string, string>();

  // 投稿画像の署名付きURL生成
  if (mediaPaths.length > 0) {
    const { data: signedUrls, error: mediaError } = await supabase.storage
      .from("posts")
      .createSignedUrls(mediaPaths, 3600);

    if (mediaError) {
      console.error(mediaError);
    }

    for (const item of signedUrls ?? []) {
      if (item.path && item.signedUrl) {
        mediaUrls.set(item.path, item.signedUrl);
      }
    }
  }

  // アイコンの署名付きURL生成
  if (iconPaths.length > 0) {
    const { data: signedUrls, error: iconError } = await supabase.storage
      .from("avatars")
      .createSignedUrls(iconPaths, 3600);

    if (iconError) {
      console.error(iconError);
    }

    for (const item of signedUrls ?? []) {
      if (item.path && item.signedUrl) {
        iconUrls.set(item.path, item.signedUrl);
      }
    }
  }

  // 投稿IDと画像パスを紐付ける
  const mediaMap = new Map<number, string>();

  for (const media of mediaList) {
    mediaMap.set(media.post_id, media.media_path);
  }

  // 各投稿に画像URLを追加
  return posts.map((post) => {
    const mediaPath = mediaMap.get(post.post_id);

    return {
      ...post,

      icon_url: post.icon_path ? (iconUrls.get(post.icon_path) ?? null) : null,

      image_url: mediaPath ? (mediaUrls.get(mediaPath) ?? null) : null,
    };
  });
}
