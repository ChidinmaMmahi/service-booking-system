import { supabase } from "@/lib/supabase";
import { normalizeUsername } from "@/lib/auth-validation";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = normalizeUsername(searchParams.get("username") || "");

  if (!username) {
    return Response.json({ available: false, error: "Username is required" }, { status: 400 });
  }

  const { data } = await supabase
    .from("users")
    .select("id")
    .eq("username", username)
    .maybeSingle();

  return Response.json({ available: !data });
}
