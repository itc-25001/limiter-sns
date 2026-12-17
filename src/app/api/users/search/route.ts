import { createClient } from "@/lib/supabase/server";

type SearchUser = {
  user_id: string;
  username: string;
  icon_path: string | null;
  following_count: number;
  follower_count: number;
  is_me: boolean;
  is_following: boolean;
};

export async function GET(request: Request) {
  const supabase = await createClient();

  // ログイン確認
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ message: "ログインしていません" }, { status: 401 });
  }

  // 検索キーワードの取得
  const { searchParams } = new URL(request.url);

  const keyword = searchParams.get("q")?.trim() ?? "";
  const offsetParam = searchParams.get("offset") ?? "0";
  const offset = Number(offsetParam);

  // 取得開始位置の確認
  if (
    !/^\d+$/.test(offsetParam) ||
    !Number.isSafeInteger(offset) ||
    offset > 2147483647
  ) {
    return Response.json(
      { message: "取得開始位置が正しくありません" },
      { status: 400 },
    );
  }

  // ユーザー検索
  const { data, error } = await supabase.rpc("search_users", {
    p_keyword: keyword,
    p_offset: offset,
  });

  if (error) {
    console.error(error);

    return Response.json(
      { message: "ユーザー検索に失敗しました" },
      { status: 500 },
    );
  }

  const users = (data ?? []) as SearchUser[];

  // アイコンのパスを重複なしで取得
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
      keyword,
      offset,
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
