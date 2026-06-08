import { supabase } from "@/lib/supabase";

export default async function Page({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  const { data: user } = await supabase
    .from("users")
    .select()
    .eq("username", username)
    .single();

  if (!user) {
    return <div>User not found</div>;
  }

  return (
    <div>
      <h1>{user.name}</h1>
    </div>
  );
}
