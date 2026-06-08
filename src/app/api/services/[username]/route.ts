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

    const { data: services, error } = await supabase
      .from("services")
      .select()
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (error) {
      console.error("Fetch services error:", error);
      return Response.json(
        { error: "Failed to fetch services" },
        { status: 500 },
      );
    }

    return Response.json(services);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
