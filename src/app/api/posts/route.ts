import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import sharp from "sharp";
import { randomUUID } from "node:crypto";
import { getPostImages } from "@/lib/getPostImages";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 3 * 1024 * 1024;
const MAX_STORAGE_SIZE = 2 * 1024 * 1024;
const BUCKET = "posts";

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

  let content: unknown;
  let file: File | null = null;

  // リクエスト形式の確認
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("multipart/form-data")) {
    // 画像付き投稿
    const formData = await request.formData().catch(() => null);

    if (!formData) {
      return Response.json(
        { message: "投稿データが正しくありません" },
        { status: 400 },
      );
    }

    content = formData.get("content");

    const images = formData.getAll("image");

    if (images.length > 1) {
      return Response.json({ message: "画像は1枚までです" }, { status: 400 });
    }

    if (images.length === 1) {
      const image = images[0];

      if (!(image instanceof File) || image.size === 0) {
        return Response.json(
          { message: "画像が正しくありません" },
          { status: 400 },
        );
      }

      file = image;
    }
  } else {
    // 通常投稿
    const body = await request.json().catch(() => null);
    content = body?.content;
  }

  // 投稿内容の確認
  if (typeof content !== "string" || !content.trim()) {
    return Response.json(
      { message: "投稿内容を入力してください" },
      { status: 400 },
    );
  }

  let imageId: string | null = null;
  let filePath: string | null = null;

  // 画像がある場合
  if (file) {
    // 容量確認
    if (file.size > MAX_FILE_SIZE) {
      return Response.json(
        { message: "画像は3MB以内にしてください" },
        { status: 413 },
      );
    }

    // ファイル形式確認
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      return Response.json(
        { message: "JPEG・PNG・WebPのみ使用できます" },
        { status: 400 },
      );
    }

    let imageBuffer: Buffer;

    // 画像の検証・圧縮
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
        .resize({
          width: 1280,
          height: 1280,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality: 80 })
        .toBuffer();
    } catch {
      return Response.json(
        { message: "画像を正常に読み込めませんでした" },
        { status: 400 },
      );
    }

    // 圧縮後の容量確認
    if (imageBuffer.length > MAX_STORAGE_SIZE) {
      return Response.json(
        { message: "圧縮後の画像が2MBを超えています" },
        { status: 413 },
      );
    }

    // UUIDで保存先を生成
    imageId = randomUUID();
    filePath = `${user.id}/${imageId}.webp`;

    const admin = createAdminClient();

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
  }

  // 画像の有無でSQL関数を切り替える
  const { data: post, error } = imageId
    ? await supabase
        .rpc("create_post_with_image", {
          p_content: content.trim(),
          p_image_id: imageId,
        })
        .single()
    : await supabase
        .rpc("create_post", {
          p_content: content.trim(),
        })
        .single();

  // 投稿失敗時
  if (error) {
    // SQL側で失敗が確定した場合、
    // アップロード済みの画像を削除
    if (
      filePath &&
      error.code === "P0001" &&
      error.message !== "IMAGE_ALREADY_USED"
    ) {
      const admin = createAdminClient();

      const { error: cleanupError } = await admin.storage
        .from(BUCKET)
        .remove([filePath]);

      if (cleanupError) {
        console.error(cleanupError);
      }
    }

    switch (error.message) {
      case "NOT_AUTHENTICATED":
        return Response.json(
          { message: "ログインしていません" },
          { status: 401 },
        );

      case "EMPTY_CONTENT":
        return Response.json(
          { message: "投稿内容を入力してください" },
          { status: 400 },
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

      case "IMAGE_NOT_FOUND":
      case "INVALID_IMAGE":
        return Response.json(
          { message: "画像が見つかりません" },
          { status: 400 },
        );

      case "IMAGE_ALREADY_USED":
        return Response.json(
          { message: "画像はすでに使用されています" },
          { status: 409 },
        );

      default:
        console.error(error);

        return Response.json(
          { message: "投稿に失敗しました" },
          { status: 500 },
        );
    }
  }

  return Response.json(
    {
      message: "投稿が完了しました",
      post,
      media_path: filePath,
    },
    { status: 201 },
  );
}
export async function GET(request: Request) {
  const supabase = await createClient();

  // ログイン確認
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ message: "ログインしていません" }, { status: 401 });
  }

  // 並び替え条件の取得
  const { searchParams } = new URL(request.url);
  const sort = searchParams.get("sort") ?? "likes";

  if (sort !== "likes" && sort !== "newest") {
    return Response.json(
      { message: "並び替え条件が正しくありません" },
      { status: 400 },
    );
  }

  // タイムライン取得
  const { data: posts, error } = await supabase.rpc("get_timeline", {
    p_sort: sort,
  });

  if (error) {
    console.error(error);

    return Response.json(
      { message: "投稿一覧の取得に失敗しました" },
      { status: 500 },
    );
  }

  try {
    // 投稿画像・アイコンURLを追加
    const result = await getPostImages(posts ?? []);

    return Response.json(
      { posts: result },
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
