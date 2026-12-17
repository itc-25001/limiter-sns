import { createClient } from "@/lib/supabase/server";

type Profile = {
  user_id: string;
  username: string;
  icon_path: string | null;
  following_count: number;
  follower_count: number;
  is_me: boolean;
  is_following: boolean;
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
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

  const { userId } = await params;

  // UUIDの確認
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(userId)) {
    return Response.json(
      { message: "ユーザーIDが正しくありません" },
      { status: 400 },
    );
  }

  // プロフィール取得
  const { data: profile, error } = await supabase
    .rpc("get_profile", {
      p_user_id: userId,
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

  // 署名付きURL生成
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
