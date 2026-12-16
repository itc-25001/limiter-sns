import Profile from "../../../_components/Profile";

// サンプルの相手ユーザー(どのアカウントを押してもこの人を表示)
const JIRO = {
  name: "山田二郎",
  follow: 98,
  followers: 240,
};

export default async function UserPage({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;
  const backHref =
    returnTo === "likes" ? "/profile?tab=likes" : "/search";

  return <Profile user={JIRO} isMe={false} backHref={backHref} />;
}
