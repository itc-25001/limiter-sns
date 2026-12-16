import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  const { email, password } = body ?? {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return Response.json(
      {
        message: "入力内容を確認してください",
      },
      { status: 400 },
    );
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    return Response.json(
      {
        message: "メールアドレスまたはパスワードが正しくありません",
      },
      { status: 401 },
    );
  }

  // 投稿制限の生成・更新
  const { error: limitError } = await supabase.rpc("refresh_daily_limits");

  if (limitError) {
    return Response.json(
      {
        message: "認証に成功しましたが、投稿制限の更新に失敗しました",
      },
      { status: 500 },
    );
  }

  return Response.json(
    {
      message: "ログインに成功しました",
      user_id: data.user.id,
    },
    { status: 200 },
  );
}
