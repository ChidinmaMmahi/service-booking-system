import { supabase } from "@/lib/supabase";
import { validateAvailabilityRequest } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const result = validateAvailabilityRequest(body);

    if (!result.valid) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    const { userId, dayOfWeek, startTime, endTime } = result.data;

    const { data: availability, error } = await supabase
      .from("availability")
      .upsert(
        {
          user_id: userId,
          day_of_week: dayOfWeek,
          start_time: startTime,
          end_time: endTime,
        },
        { onConflict: "user_id,day_of_week" },
      )
      .select()
      .single();

    if (error) {
      console.error("Availability upsert error:", error);
      return Response.json(
        { error: "Failed to save availability" },
        { status: 500 },
      );
    }

    return Response.json(availability, { status: 201 });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Server error" }, { status: 500 });
  }
}
