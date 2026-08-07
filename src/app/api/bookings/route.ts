import { supabase } from "@/lib/supabase";
import { validateBookingRequest } from "@/lib/validation";
import { addMinutesToTime } from "@/lib/slots";
import { buildProviderMessage, generateWhatsAppLink, sendWhatsAppMessage } from "@/lib/whatsapp";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const result = validateBookingRequest(body);

    if (!result.valid) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    const {
      serviceId,
      date,
      startTime,
      clientName,
      clientPhone,
      clientEmail,
      notes,
    } = result.data;

    const { data: service, error: serviceError } = await supabase
      .from("services")
      .select("*, users(*)")
      .eq("id", serviceId)
      .eq("is_active", true)
      .single();

    if (serviceError || !service) {
      return Response.json({ error: "Service not found" }, { status: 400 });
    }

    const endTime = addMinutesToTime(startTime, service.duration);

    const bookingDate = new Date(date + "T00:00:00");
    const dayOfWeek = bookingDate.getDay();

    const { data: availability } = await supabase
      .from("availability")
      .select()
      .eq("user_id", service.user_id)
      .eq("day_of_week", dayOfWeek)
      .single();

    if (!availability) {
      return Response.json(
        { error: "Provider is not available on this day" },
        { status: 400 },
      );
    }

    if (startTime < availability.start_time || endTime > availability.end_time) {
      return Response.json(
        { error: "Requested time is outside the provider's available hours" },
        { status: 400 },
      );
    }

    const { data: overlapping } = await supabase
      .from("bookings")
      .select()
      .eq("user_id", service.user_id)
      .eq("date", date)
      .neq("status", "cancelled")
      .lt("start_time", endTime)
      .gt("end_time", startTime)
      .limit(1);

    if (overlapping && overlapping.length > 0) {
      return Response.json(
        { error: "This time slot is already booked" },
        { status: 409 },
      );
    }

    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .insert({
        user_id: service.user_id,
        service_id: serviceId,
        client_name: clientName,
        client_phone: clientPhone,
        client_email: clientEmail || null,
        date,
        start_time: startTime,
        end_time: endTime,
        status: "pending",
        notes: notes || null,
      })
      .select()
      .single();

    if (bookingError) {
      console.error("Booking insert error:", bookingError);
      return Response.json(
        { error: "Failed to create booking" },
        { status: 500 },
      );
    }

    const dashboardUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/dashboard`;
    const message = buildProviderMessage(booking, service, dashboardUrl);
    const whatsappLink = generateWhatsAppLink(service.users.phone, message);

    sendWhatsAppMessage(service.users.phone, message).catch((err) => {
      console.error("Failed to send WhatsApp notification:", err);
    });

    return Response.json({ ...booking, whatsappLink }, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const status = searchParams.get("status");

    if (!userId) {
      return Response.json({ error: "userId is required" }, { status: 400 });
    }

    let query = supabase
      .from("bookings")
      .select("*, services(*)")
      .eq("user_id", userId)
      .order("date", { ascending: true })
      .order("start_time", { ascending: true });

    if (status) {
      query = query.eq("status", status);
    }

    const { data: bookings, error } = await query;

    if (error) {
      console.error("Fetch bookings error:", error);
      return Response.json(
        { error: "Failed to fetch bookings" },
        { status: 500 },
      );
    }

    return Response.json(bookings);
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
