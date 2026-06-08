import { supabase } from "@/lib/supabase";

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> },
) {
  try {
    const { username } = await context.params;

    const { data: user } = await supabase
      .from("users")
      .select("id")
      .eq("username", username)
      .single();

    if (!user) {
      return Response.json({ error: "Provider not found" }, { status: 404 });
    }

    const { data: availability, error } = await supabase
      .from("availability")
      .select()
      .eq("user_id", user.id)
      .order("day_of_week", { ascending: true });

    if (error) {
      console.error("Fetch availability error:", error);
      return Response.json(
        { error: "Failed to fetch availability" },
        { status: 500 },
      );
    }

    return Response.json(availability);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
