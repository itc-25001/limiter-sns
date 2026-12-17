import { createClient } from "@/lib/supabase/server";

type FollowUser = {
  user_id: string;
  username: string;
  icon_path: string | null;
  is_me: boolean;
  is_following: boolean;
  followed_at: string;
};

export async function getFollowList(
  userId: string,
  type: "following" | "followers",
) {
  const supabase = await createClient();

  // ログイン確認
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ message: "ログインしていません" }, { status: 401 });
  }

  // UUIDの確認
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(userId)) {
    return Response.json(
      { message: "ユーザーIDが正しくありません" },
      { status: 400 },
    );
  }

  // ユーザーの存在確認
  const { data: target, error: targetError } = await supabase
    .from("users")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (targetError) {
    console.error(targetError);

    return Response.json(
      { message: "ユーザー情報の取得に失敗しました" },
      { status: 500 },
    );
  }

  if (!target) {
    return Response.json(
      { message: "ユーザーが見つかりません" },
      { status: 404 },
    );
  }

  // フォロー・フォロワー一覧の取得
  const { data, error } = await supabase.rpc("get_follow_list", {
    p_user_id: userId,
    p_type: type,
  });

  if (error) {
    console.error(error);

    return Response.json(
      { message: "一覧の取得に失敗しました" },
      { status: 500 },
    );
  }

  const users = (data ?? []) as FollowUser[];

  // アイコンのパスを取得
  const iconPaths = [
    ...new Set(
      users
        .map((u) => u.icon_path)
        .filter((path): path is string => Boolean(path)),
    ),
  ];

  const iconUrls = new Map<string, string>();

  // 署名付きURLをまとめて生成
  if (iconPaths.length > 0) {
    const { data: signedUrls, error: urlError } = await supabase.storage
      .from("avatars")
      .createSignedUrls(iconPaths, 3600);

    if (urlError) {
      console.error(urlError);
    }

    for (const item of signedUrls ?? []) {
      if (item.path && item.signedUrl) {
        iconUrls.set(item.path, item.signedUrl);
      }
    }
  }

  // 各ユーザーにアイコンURLを追加
  const result = users.map((u) => ({
    ...u,
    icon_url: u.icon_path ? (iconUrls.get(u.icon_path) ?? null) : null,
  }));

  return Response.json(
    {
      type,
      users: result,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
