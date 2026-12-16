import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json(
      {
        message: "ログインしていません",
      },
      { status: 401 },
    );
  }

  const body = await request.json().catch(() => null);
  const { content } = body ?? {};

  if (typeof content !== "string" || !content.trim()) {
    return Response.json(
      {
        message: "投稿内容を入力してください",
      },
      { status: 400 },
    );
  }

  const { data: post, error } = await supabase
    .rpc("create_post", {
      p_content: content.trim(),
    })
    .single();

  if (error) {
    switch (error.message) {
      case "NOT_AUTHENTICATED":
        return Response.json(
          {
            message: "ログインしていません",
          },
          { status: 401 },
        );

      case "EMPTY_CONTENT":
        return Response.json(
          {
            message: "投稿内容を入力してください",
          },
          { status: 400 },
        );

      case "POST_BANNED":
        return Response.json(
          {
            message: "現在、投稿が禁止されています",
          },
          { status: 403 },
        );

      case "POST_LIMIT_EXCEEDED":
        return Response.json(
          {
            message: "本日の投稿回数を使い切りました",
          },
          { status: 403 },
        );

      case "CHAR_LIMIT_EXCEEDED":
        return Response.json(
          {
            message: "文字数の上限を超えています",
          },
          { status: 400 },
        );

      default:
        return Response.json(
          {
            message: "投稿に失敗しました",
          },
          { status: 500 },
        );
    }
  }

  return Response.json(
    {
      message: "投稿が完了しました",
      post,
    },
    { status: 201 },
  );
}
export async function GET() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json(
      {
        message: "ログインしていません",
      },
      { status: 401 },
    );
  }

  const { data: posts, error } = await supabase.rpc("get_timeline");

  if (error) {
    console.error(error);
    return Response.json(
      {
        message: "投稿一覧の取得に失敗しました",
      },
      { status: 500 },
    );
  }

  return Response.json(
    {
      posts: posts,
    },
    { status: 200 },
  );
}
