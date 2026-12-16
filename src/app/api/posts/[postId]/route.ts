import { createClient } from "@/lib/supabase/server";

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
    return Response.json(
      {
        message: "ログインしていません",
      },
      { status: 401 },
    );
  }

  const { postId } = await params;
  const id = Number(postId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json(
      {
        message: "投稿IDが正しくありません",
      },
      { status: 400 },
    );
  }

  const { data: deleted, error } = await supabase.rpc("delete_post", {
    p_post_id: id,
  });

  if (error) {
    return Response.json(
      {
        message: "投稿の削除に失敗しました",
      },
      { status: 500 },
    );
  }

  if (!deleted) {
    return Response.json(
      {
        message: "削除可能な投稿が見つかりません",
      },
      { status: 404 },
    );
  }

  return Response.json(
    {
      message: "投稿を削除しました",
    },
    { status: 200 },
  );
}
