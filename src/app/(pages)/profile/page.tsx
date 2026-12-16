import Profile from "../../_components/Profile";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const initialTab = tab === "likes" || tab === "replies" ? tab : "posts";

  return <Profile initialTab={initialTab} />;
}
