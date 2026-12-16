import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return Response.json(
      {
        message: "ログインしていません",
      },
      { status: 401 },
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("user_id, username, icon_path")
    .eq("user_id", user.id)
    .single();

  if (profileError) {
    return Response.json(
      {
        message: "ユーザー情報の取得に失敗しました",
      },
      { status: 500 },
    );
  }

  return Response.json(
    {
      user: profile,
    },
    { status: 200 },
  );
}
