import { createClient } from "@/lib/supabase/server";
import { getPostImages } from "@/lib/getPostImages";

type ProfilePost = {
  post_id: number;
  user_id: string;
  username: string;
  icon_path: string | null;
  parent_post_id: number | null;
  reply_to_username: string | null;
  content: string;
  created_at: string;
  like_count: number;
  reply_count: number;
  liked_by_me: boolean;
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
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(userId)) {
    return Response.json(
      { message: "ユーザーIDが正しくありません" },
      { status: 400 },
    );
  }

  // タブの取得
  const { searchParams } = new URL(request.url);
  const tab = searchParams.get("tab") ?? "posts";

  if (!["posts", "replies", "likes"].includes(tab)) {
    return Response.json(
      { message: "タブの指定が正しくありません" },
      { status: 400 },
    );
  }

  // 投稿・返信・いいね一覧の取得
  const { data, error } = await supabase.rpc("get_profile_posts", {
    p_user_id: userId,
    p_tab: tab,
  });

  if (error) {
    console.error(error);

    return Response.json(
      { message: "投稿一覧の取得に失敗しました" },
      { status: 500 },
    );
  }

  const posts = (data ?? []) as ProfilePost[];

  try {
    // 投稿画像・アイコンURLを追加
    const result = await getPostImages(posts);

    return Response.json(
      {
        tab,
        posts: result,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "private, no-store",
        },
      },
    );
  } catch (error) {
    console.error(error);

    return Response.json(
      { message: "投稿画像の取得に失敗しました" },
      { status: 500 },
    );
  }
}
