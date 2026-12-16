import { createClient } from "@/lib/supabase/server";

type DailyLimit = {
  limit_id: number;
  user_id: string;
  limit_date: string;
  post_limit: number;
  post_used: number;
  max_chars_per_post: number;
};

export async function POST() {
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

  const { data: limit, error: limitError } = await supabase
    .rpc("refresh_daily_limits")
    .single()
    .overrideTypes<DailyLimit, { merge: false }>();

  if (limitError || !limit) {
    return Response.json(
      {
        message: "投稿制限の取得に失敗しました",
      },
      { status: 500 },
    );
  }

  const { data: stamps, error: stampsError } = await supabase
    .from("user_stamps")
    .select("post_stamps, char_stamps")
    .eq("user_id", user.id)
    .single();

  if (stampsError || !stamps) {
    return Response.json(
      {
        message: "スタンプの取得に失敗しました",
      },
      { status: 500 },
    );
  }

  return Response.json(
    {
      limitDate: limit.limit_date,
      postMax: limit.post_limit,
      postRemaining: limit.post_limit - limit.post_used,
      charMax: limit.max_chars_per_post,
      postStamps: stamps.post_stamps,
      charStamps: stamps.char_stamps,
    },
    { status: 200 },
  );
}
