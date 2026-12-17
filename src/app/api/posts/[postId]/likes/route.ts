import { createClient } from "@/lib/supabase/server";

// いいね
export async function POST(
  request: Request,
  { params }: { params: Promise<{ postId: string }> },
) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ message: "ログインしていません" }, { status: 401 });
  }

  const { postId } = await params;
  const id = Number(postId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json(
      { message: "投稿IDが正しくありません" },
      { status: 400 },
    );
  }

  const { data: liked, error } = await supabase.rpc("like_post", {
    p_post_id: id,
  });

  if (error) {
    if (error.message === "POST_NOT_FOUND") {
      return Response.json(
        { message: "投稿が見つかりません" },
        { status: 404 },
      );
    }

    console.error(error);

    return Response.json({ message: "いいねに失敗しました" }, { status: 500 });
  }

  if (!liked) {
    return Response.json(
      { message: "すでにいいねしています" },
      { status: 200 },
    );
  }

  return Response.json({ message: "いいねしました" }, { status: 201 });
}

// いいね解除
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ postId: string }> },
) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ message: "ログインしていません" }, { status: 401 });
  }

  const { postId } = await params;
  const id = Number(postId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json(
      { message: "投稿IDが正しくありません" },
      { status: 400 },
    );
  }

  const { data: unliked, error } = await supabase.rpc("unlike_post", {
    p_post_id: id,
  });

  if (error) {
    console.error(error);

    return Response.json(
      { message: "いいね解除に失敗しました" },
      { status: 500 },
    );
  }

  if (!unliked) {
    return Response.json({ message: "いいねしていません" }, { status: 200 });
  }

  return Response.json({ message: "いいねを解除しました" }, { status: 200 });
}
