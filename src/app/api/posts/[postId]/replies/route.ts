import { createClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ postId: string }> },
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

  // 返信先の投稿IDを取得
  const { postId } = await params;
  const id = Number(postId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json(
      { message: "投稿IDが正しくありません" },
      { status: 400 },
    );
  }

  // 返信内容の取得
  const body = await request.json().catch(() => null);
  const { content } = body ?? {};

  // 空欄チェック
  if (typeof content !== "string" || !content.trim()) {
    return Response.json(
      { message: "返信内容を入力してください" },
      { status: 400 },
    );
  }

  // Supabaseの返信関数を実行
  const { data: reply, error } = await supabase
    .rpc("create_reply", {
      p_content: content.trim(),
      p_parent_post_id: id,
    })
    .single();

  // エラー処理
  if (error) {
    switch (error.message) {
      case "NOT_AUTHENTICATED":
        return Response.json(
          { message: "ログインしていません" },
          { status: 401 },
        );

      case "EMPTY_CONTENT":
        return Response.json(
          { message: "返信内容を入力してください" },
          { status: 400 },
        );

      case "PARENT_POST_NOT_FOUND":
        return Response.json(
          { message: "返信先の投稿が見つかりません" },
          { status: 404 },
        );

      case "POST_BANNED":
        return Response.json(
          { message: "現在、投稿が禁止されています" },
          { status: 403 },
        );

      case "POST_LIMIT_EXCEEDED":
        return Response.json(
          { message: "本日の投稿回数を使い切りました" },
          { status: 403 },
        );

      case "CHAR_LIMIT_EXCEEDED":
        return Response.json(
          { message: "文字数の上限を超えています" },
          { status: 400 },
        );

      default:
        console.error(error);
        return Response.json(
          { message: "返信に失敗しました" },
          { status: 500 },
        );
    }
  }

  // 返信成功
  return Response.json(
    {
      message: "返信が完了しました",
      reply,
    },
    { status: 201 },
  );
}
export async function GET(
  request: Request,
  { params }: { params: Promise<{ postId: string }> },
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

  // 投稿IDの取得
  const { postId } = await params;
  const id = Number(postId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json(
      { message: "投稿IDが正しくありません" },
      { status: 400 },
    );
  }

  // 返信一覧の取得
  const { data: replies, error } = await supabase.rpc("get_replies", {
    p_parent_post_id: id,
  });

  if (error) {
    console.error(error);

    return Response.json(
      { message: "返信一覧の取得に失敗しました" },
      { status: 500 },
    );
  }

  return Response.json({ replies: replies }, { status: 200 });
}
