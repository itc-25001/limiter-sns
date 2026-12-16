import Profile from "../../../_components/Profile";

// サンプルの相手ユーザー(どのアカウントを押してもこの人を表示)
const JIRO = {
  name: "山田二郎",
  follow: 98,
  followers: 240,
};

export default function UserPage() {
  return <Profile user={JIRO} isMe={false} />;
}
