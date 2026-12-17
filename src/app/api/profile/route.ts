import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();

  // ログイン確認
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ message: "ログインしていません" }, { status: 401 });
  }

  // プロフィールの型を定義
  type Profile = {
    user_id: string;
    username: string;
    icon_path: string | null;
    following_count: number;
    follower_count: number;
    is_me: boolean;
    is_following: boolean;
  };

  // プロフィール取得
  const { data: profile, error } = await supabase
    .rpc("get_profile", {
      p_user_id: user.id,
    })
    .maybeSingle<Profile>();

  if (error) {
    console.error(error);

    return Response.json(
      { message: "プロフィールの取得に失敗しました" },
      { status: 500 },
    );
  }

  if (!profile) {
    return Response.json(
      { message: "ユーザーが見つかりません" },
      { status: 404 },
    );
  }

  // 署名付きURLの生成
  let iconUrl: string | null = null;

  if (profile.icon_path) {
    const { data, error: urlError } = await supabase.storage
      .from("avatars")
      .createSignedUrl(profile.icon_path, 3600);

    if (urlError) {
      console.error(urlError);
    } else {
      iconUrl = data.signedUrl;
    }
  }

  return Response.json(
    {
      profile: {
        ...profile,
        icon_url: iconUrl,
      },
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
export async function PATCH(request: Request) {
  const supabase = await createClient();

  // ログイン確認
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ message: "ログインしていません" }, { status: 401 });
  }

  // 入力内容の取得
  const body = await request.json().catch(() => null);
  const { username } = body ?? {};

  // 空欄チェック
  if (typeof username !== "string" || !username.trim()) {
    return Response.json(
      { message: "ユーザー名を入力してください" },
      { status: 400 },
    );
  }

  // ユーザー名を更新
  const { data: profile, error } = await supabase
    .from("users")
    .update({
      username: username.trim(),
    })
    .eq("user_id", user.id)
    .select("user_id, username, icon_path")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return Response.json(
        { message: "このユーザー名は既に使用されています" },
        { status: 409 },
      );
    }

    console.error(error);

    return Response.json(
      { message: "プロフィールの更新に失敗しました" },
      { status: 500 },
    );
  }

  if (!profile) {
    return Response.json(
      { message: "更新可能なユーザーが見つかりません" },
      { status: 404 },
    );
  }

  return Response.json(
    {
      message: "プロフィールを更新しました",
      profile,
    },
    { status: 200 },
  );
}
