import { createClient } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const supabase = await createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const { status } = body;

    if (!status || !["pending", "confirmed", "cancelled"].includes(status)) {
      return Response.json({ error: "Invalid status" }, { status: 400 });
    }

    const { data: updated, error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", id)
      .eq("user_id", authUser.id)
      .select("*, services(*)")
      .single();

    if (error) {
      console.error("Booking update error:", error);
      if (error.code === "PGRST116") {
        return Response.json({ error: "Booking not found" }, { status: 404 });
      }
      return Response.json(
        { error: "Failed to update booking" },
        { status: 500 },
      );
    }

    return Response.json(updated);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
