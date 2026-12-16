import { createClient } from "@/lib/supabase/server";

export async function POST() {
  const supabase = await createClient();

  const { error } = await supabase.auth.signOut({
    scope: "local",
  });

  if (error) {
    return Response.json(
      {
        message: "ログアウトに失敗しました",
      },
      { status: 500 },
    );
  }

  return Response.json(
    {
      message: "ログアウトしました",
    },
    { status: 200 },
  );
}
