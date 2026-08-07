import { createClient } from "@/lib/supabase/server";
import { validateServiceRequest } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const result = validateServiceRequest(body);

    if (!result.valid) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    const { name, description, duration, price } = result.data;

    const { data: existingProfile } = await supabase
      .from("users")
      .select("id")
      .eq("id", authUser.id)
      .maybeSingle();

    if (!existingProfile) {
      const meta = authUser.user_metadata ?? {};
      const username =
        (typeof meta.username === "string" && meta.username) ||
        (authUser.email?.split("@")[0] ?? "user");

      const { error: profileError } = await supabase.from("users").insert({
        id: authUser.id,
        name: (typeof meta.name === "string" && meta.name) || username,
        username,
        email: authUser.email ?? "",
        phone: (typeof meta.phone === "string" && meta.phone) || "",
        timezone:
          (typeof meta.timezone === "string" && meta.timezone) || "Africa/Lagos",
      });

      if (profileError) {
        console.error("Profile create error:", profileError);
        return Response.json(
          {
            error:
              "Your account profile is missing. Go back to step 1 or insert a users row with your Auth user id.",
          },
          { status: 400 },
        );
      }
    }

    const { data: service, error } = await supabase
      .from("services")
      .insert({
        user_id: authUser.id,
        name,
        description: description || "",
        duration,
        price,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      console.error("Service create error:", error);
      return Response.json(
        { error: error.message || "Failed to create service" },
        { status: 500 },
      );
    }

    return Response.json(service, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
