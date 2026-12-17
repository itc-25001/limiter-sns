import { createClient } from "@/lib/supabase/server";

type Context = {
  params: Promise<{ userId: string }>;
};

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// フォロー・解除の共通処理
async function handleFollow(context: Context, action: "follow" | "unfollow") {
  const supabase = await createClient();

  // ログイン確認
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ message: "ログインしていません" }, { status: 401 });
  }

  const { userId } = await context.params;

  // UUIDの確認
  if (!uuidRegex.test(userId)) {
    return Response.json(
      { message: "ユーザーIDが正しくありません" },
      { status: 400 },
    );
  }

  // 自分自身へのフォロー禁止
  if (user.id === userId.toLowerCase()) {
    return Response.json(
      { message: "自分自身をフォローすることはできません" },
      { status: 400 },
    );
  }

  // フォロー対象の存在確認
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

  // フォロー処理
  if (action === "follow") {
    const { error } = await supabase.from("follows").insert({
      follower_id: user.id,
      following_id: userId,
    });

    if (error) {
      // 重複フォロー
      if (error.code === "23505") {
        return Response.json(
          {
            message: "すでにフォローしています",
            is_following: true,
          },
          { status: 200 },
        );
      }

      if (error.code === "23503") {
        return Response.json(
          { message: "ユーザーが見つかりません" },
          { status: 404 },
        );
      }

      console.error(error);

      return Response.json(
        { message: "フォローに失敗しました" },
        { status: 500 },
      );
    }

    return Response.json(
      {
        message: "フォローしました",
        is_following: true,
      },
      { status: 201 },
    );
  }

  // フォロー解除処理
  const { data: deleted, error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", user.id)
    .eq("following_id", userId)
    .select("following_id")
    .maybeSingle();

  if (error) {
    console.error(error);

    return Response.json(
      { message: "フォロー解除に失敗しました" },
      { status: 500 },
    );
  }

  if (!deleted) {
    return Response.json(
      {
        message: "フォローしていません",
        is_following: false,
      },
      { status: 200 },
    );
  }

  return Response.json(
    {
      message: "フォローを解除しました",
      is_following: false,
    },
    { status: 200 },
  );
}

// フォロー
export async function POST(request: Request, context: Context) {
  return handleFollow(context, "follow");
}

// フォロー解除
export async function DELETE(request: Request, context: Context) {
  return handleFollow(context, "unfollow");
}
