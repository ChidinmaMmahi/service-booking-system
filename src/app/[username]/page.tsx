import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import BookingFlow from "@/components/booking/BookingFlow";

export default async function BookingPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;

  const { data: user } = await supabase
    .from("users")
    .select("*")
    .eq("username", username)
    .single();

  if (!user) {
    notFound();
  }

  const { data: services } = await supabase
    .from("services")
    .select()
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("name");

  const { data: availability } = await supabase
    .from("availability")
    .select()
    .eq("user_id", user.id)
    .order("day_of_week");

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-lg px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
        <p className="mt-1 text-gray-500">Book an appointment</p>

        <BookingFlow
          username={user.username}
          services={services || []}
          availability={availability || []}
        />
      </div>
    </main>
  );
}
