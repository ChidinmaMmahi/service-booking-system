import { createClient } from "@/lib/supabase/server";
import { validateAvailabilityRequest } from "@/lib/validation";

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

    const items = Array.isArray(body.schedule) ? body.schedule : [body];

    if (items.length === 0) {
      return Response.json(
        { error: "Add at least one available day" },
        { status: 400 },
      );
    }

    const rows: {
      user_id: string;
      day_of_week: number;
      start_time: string;
      end_time: string;
    }[] = [];

    for (const item of items) {
      const result = validateAvailabilityRequest(item);
      if (!result.valid) {
        return Response.json({ error: result.error }, { status: 400 });
      }
      rows.push({
        user_id: authUser.id,
        day_of_week: result.data.dayOfWeek,
        start_time: result.data.startTime,
        end_time: result.data.endTime,
      });
    }

    const { data: availability, error } = await supabase
      .from("availability")
      .upsert(rows, { onConflict: "user_id,day_of_week" })
      .select();

    if (error) {
      console.error("Availability upsert error:", error);
      return Response.json(
        { error: error.message || "Failed to save availability" },
        { status: 500 },
      );
    }

    return Response.json(availability, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
