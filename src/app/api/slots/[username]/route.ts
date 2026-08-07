import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { getAvailableSlots } from "@/lib/slots";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await context.params;
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    const serviceId = searchParams.get("serviceId");

    if (!date || !serviceId) {
      return Response.json(
        { error: "date and serviceId are required" },
        { status: 400 }
      );
    }

    const { data: user } = await supabase
      .from("users")
      .select("id")
      .eq("username", username)
      .single();

    if (!user) {
      return Response.json({ error: "Provider not found" }, { status: 404 });
    }

    const { data: service } = await supabase
      .from("services")
      .select()
      .eq("id", serviceId)
      .eq("is_active", true)
      .single();

    if (!service) {
      return Response.json({ error: "Service not found" }, { status: 404 });
    }

    const bookingDate = new Date(date);
    const dayOfWeek = bookingDate.getUTCDay();

    const { data: availability } = await supabase
      .from("availability")
      .select()
      .eq("user_id", user.id)
      .eq("day_of_week", dayOfWeek)
      .single();

    if (!availability) {
      return Response.json({ slots: [] });
    }

    const { data: existingBookings } = await supabase
      .from("bookings")
      .select("start_time, end_time, status")
      .eq("user_id", user.id)
      .eq("date", date)
      .neq("status", "cancelled");

    const slots = getAvailableSlots(
      availability,
      service.duration,
      existingBookings || []
    );

    return Response.json({ slots });
  } catch (error) {
    console.error("Error fetching slots:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
