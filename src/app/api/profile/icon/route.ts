import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import sharp from "sharp";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 3 * 1024 * 1024;
const BUCKET = "avatars";

export async function POST(request: Request) {
  const supabase = await createClient();

  // ログイン確認
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ message: "ログインしていません" }, { status: 401 });
  }

  // 画像ファイルの取得
  const formData = await request.formData().catch(() => null);
  const file = formData?.get("icon");

  if (!(file instanceof File) || file.size === 0) {
    return Response.json(
      { message: "画像を選択してください" },
      { status: 400 },
    );
  }

  // ファイルサイズ確認
  if (file.size > MAX_FILE_SIZE) {
    return Response.json(
      { message: "画像は3MB以内にしてください" },
      { status: 413 },
    );
  }

  // 画像形式確認
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    return Response.json(
      { message: "JPEG・PNG・WebPのみ使用できます" },
      { status: 400 },
    );
  }

  // 画像の検証・圧縮・変換
  let imageBuffer: Buffer;

  try {
    const buffer = Buffer.from(await file.arrayBuffer());

    const image = sharp(buffer, {
      limitInputPixels: 25000000,
    });

    const metadata = await image.metadata();

    if (
      !metadata.format ||
      !["jpeg", "png", "webp"].includes(metadata.format)
    ) {
      throw new Error("INVALID_IMAGE");
    }

    imageBuffer = await image
      .rotate()
      .resize(256, 256, {
        fit: "cover",
      })
      .webp({ quality: 80 })
      .toBuffer();
  } catch {
    return Response.json(
      { message: "画像を正常に読み込めませんでした" },
      { status: 400 },
    );
  }

  // 現在のアイコンを取得
  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("icon_path")
    .eq("user_id", user.id)
    .single();

  if (profileError || !profile) {
    return Response.json(
      { message: "ユーザー情報の取得に失敗しました" },
      { status: 500 },
    );
  }

  const admin = createAdminClient();

  // バケット設定の確認
  const { data: bucket, error: bucketError } =
    await admin.storage.getBucket(BUCKET);

  if (bucketError || !bucket || bucket.public) {
    return Response.json(
      { message: "非公開の画像保存先を確認できません" },
      { status: 500 },
    );
  }

  // UUIDで保存先を生成
  const filePath = `${user.id}/${randomUUID()}.webp`;

  // Storageにアップロード
  const { error: uploadError } = await admin.storage
    .from(BUCKET)
    .upload(filePath, imageBuffer, {
      contentType: "image/webp",
      upsert: false,
    });

  if (uploadError) {
    console.error(uploadError);

    return Response.json(
      { message: "画像の保存に失敗しました" },
      { status: 500 },
    );
  }

  // データベースの保存先を更新
  let query = supabase
    .from("users")
    .update({ icon_path: filePath })
    .eq("user_id", user.id);

  // 同時更新による上書きを防止
  query =
    profile.icon_path === null
      ? query.is("icon_path", null)
      : query.eq("icon_path", profile.icon_path);

  const { data: updated, error: updateError } = await query
    .select("icon_path")
    .maybeSingle();

  if (updateError || !updated) {
    // 更新できなかった画像を削除
    const { error: cleanupError } = await admin.storage
      .from(BUCKET)
      .remove([filePath]);

    if (cleanupError) console.error(cleanupError);

    return Response.json(
      { message: "プロフィール画像の更新に失敗しました" },
      { status: updateError ? 500 : 409 },
    );
  }

  // 古い画像を削除
  const oldPath = profile.icon_path;

  if (
    typeof oldPath === "string" &&
    oldPath.startsWith(`${user.id}/`) &&
    /^[0-9a-f-]{36}\.webp$/i.test(oldPath.slice(user.id.length + 1))
  ) {
    const { error: deleteError } = await admin.storage
      .from(BUCKET)
      .remove([oldPath]);

    if (deleteError) {
      console.error(deleteError);
    }
  }

  return Response.json(
    {
      message: "プロフィール画像を更新しました",
      icon_path: filePath,
    },
    { status: 200 },
  );
}
export async function DELETE() {
  const supabase = await createClient();

  // ログイン確認
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ message: "ログインしていません" }, { status: 401 });
  }

  // 現在の画像パスを取得
  const { data: profile, error } = await supabase
    .from("users")
    .select("icon_path")
    .eq("user_id", user.id)
    .single();

  if (error || !profile) {
    return Response.json(
      { message: "ユーザー情報の取得に失敗しました" },
      { status: 500 },
    );
  }

  // 画像が設定されていない場合
  if (!profile.icon_path) {
    return Response.json(
      { message: "すでにデフォルトアイコンです" },
      { status: 200 },
    );
  }

  const oldPath = profile.icon_path;

  // 本人の画像パスか確認
  const fileName = oldPath.slice(user.id.length + 1);

  if (
    !oldPath.startsWith(`${user.id}/`) ||
    !/^[0-9a-f-]{36}\.webp$/i.test(fileName)
  ) {
    return Response.json(
      { message: "画像パスが正しくありません" },
      { status: 400 },
    );
  }

  // データベースの画像パスをNULLに戻す
  const { data: updated, error: updateError } = await supabase
    .from("users")
    .update({ icon_path: null })
    .eq("user_id", user.id)
    .eq("icon_path", oldPath)
    .select("user_id")
    .maybeSingle();

  if (updateError || !updated) {
    return Response.json(
      { message: "アイコンの更新に失敗しました" },
      { status: updateError ? 500 : 409 },
    );
  }

  // Storageから画像を削除
  const admin = createAdminClient();

  const { error: deleteError } = await admin.storage
    .from(BUCKET)
    .remove([oldPath]);

  if (deleteError) {
    console.error(deleteError);

    return Response.json(
      {
        message: "デフォルトに戻しましたが、画像ファイルの削除に失敗しました",
        icon_path: null,
      },
      { status: 500 },
    );
  }

  return Response.json(
    {
      message: "デフォルトアイコンに戻しました",
      icon_path: null,
    },
    { status: 200 },
  );
}
