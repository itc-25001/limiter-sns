import { getFollowList } from "@/lib/getFollowList";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId } = await params;

  return getFollowList(userId, "following");
}
