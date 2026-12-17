import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function DELETE(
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

  // 投稿IDの確認
  const { postId } = await params;
  const id = Number(postId);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return Response.json(
      { message: "投稿IDが正しくありません" },
      { status: 400 },
    );
  }

  // 投稿の論理削除
  const { data: deleted, error } = await supabase.rpc("delete_post", {
    p_post_id: id,
  });

  if (error) {
    console.error(error);

    return Response.json(
      { message: "投稿の削除に失敗しました" },
      { status: 500 },
    );
  }

  const admin = createAdminClient();

  // 本人の削除済み投稿であることを確認
  const { data: post, error: postError } = await admin
    .from("posts")
    .select("post_id")
    .eq("post_id", id)
    .eq("user_id", user.id)
    .not("deleted_at", "is", null)
    .maybeSingle();

  if (postError) {
    console.error(postError);

    return Response.json(
      { message: "削除状態の確認に失敗しました" },
      { status: 500 },
    );
  }

  if (!post) {
    return Response.json(
      { message: "削除可能な投稿が見つかりません" },
      { status: 404 },
    );
  }

  // 投稿に紐づく画像を取得
  const { data: mediaList, error: mediaError } = await admin
    .from("post_media")
    .select("media_id, media_path")
    .eq("post_id", id);

  if (mediaError) {
    console.error(mediaError);

    return Response.json(
      { message: "投稿画像の取得に失敗しました。再試行してください" },
      { status: 500 },
    );
  }

  // 削除済みで画像も残っていない場合
  if (!deleted && mediaList.length === 0) {
    return Response.json(
      { message: "削除可能な投稿が見つかりません" },
      { status: 404 },
    );
  }

  // 画像がある場合
  if (mediaList.length > 0) {
    const paths = mediaList.map((media) => media.media_path);

    // 本人の画像パスか確認
    const validPaths = paths.every((path) => {
      if (typeof path !== "string") return false;

      const fileName = path.slice(user.id.length + 1);

      return (
        path.startsWith(`${user.id}/`) &&
        /^[0-9a-f-]{36}\.webp$/i.test(fileName)
      );
    });

    if (!validPaths) {
      return Response.json(
        { message: "画像パスが正しくありません" },
        { status: 500 },
      );
    }

    // Storageから画像を削除
    const { error: storageError } = await admin.storage
      .from("posts")
      .remove(paths);

    if (storageError) {
      console.error(storageError);

      return Response.json(
        {
          message:
            "投稿は削除されましたが、画像の削除に失敗しました。再試行してください",
        },
        { status: 500 },
      );
    }

    // データベースから画像情報を削除
    const { error: deleteMediaError } = await admin
      .from("post_media")
      .delete()
      .eq("post_id", id)
      .in(
        "media_id",
        mediaList.map((media) => media.media_id),
      );

    if (deleteMediaError) {
      console.error(deleteMediaError);

      return Response.json(
        {
          message: "画像情報の削除に失敗しました。再試行してください",
        },
        { status: 500 },
      );
    }
  }

  return Response.json({ message: "投稿を削除しました" }, { status: 200 });
}
