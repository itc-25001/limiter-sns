import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  const { username, email, password } = body ?? {};

  if (
    typeof username !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !username.trim() ||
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

  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        username: username.trim(),
      },
    },
  });

  if (error) {
    return Response.json(
      {
        message: "ユーザー登録に失敗しました",
      },
      { status: 400 },
    );
  }

  if (data.session) {
    const { error: limitError } = await supabase.rpc("refresh_daily_limits");

    if (limitError) {
      return Response.json(
        {
          message: "登録は完了しましたが、投稿制限の生成に失敗しました",
        },
        { status: 500 },
      );
    }
  }

  return Response.json(
    {
      message: "ユーザー登録が完了しました",
      user_id: data.user?.id,
    },
    { status: 201 },
  );
}
