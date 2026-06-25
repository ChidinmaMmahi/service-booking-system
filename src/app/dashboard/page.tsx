import { supabase } from "@/lib/supabase";
import BookingList from "@/components/dashboard/BookingList";
import StatsOverview from "@/components/dashboard/StatsOverview";
import type { BookingWithService } from "@/types";

async function getCurrentUser() {
  const { data: user } = await supabase
    .from("users")
    .select("*")
    .limit(1)
    .single();
  return user;
}

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Please log in to view your dashboard.</p>
      </div>
    );
  }

  const { data: bookings } = await supabase
    .from("bookings")
    .select("*, services(*)")
    .eq("user_id", user.id)
    .order("date", { ascending: true })
    .order("start_time", { ascending: true });

  const allBookings = (bookings || []) as BookingWithService[];

  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  const startOfWeekStr = startOfWeek.toISOString().split("T")[0];
  const todayStr = today.toISOString().split("T")[0];

  const thisWeekBookings = allBookings.filter(
    (b) => b.date >= startOfWeekStr && b.date <= todayStr
  );

  const confirmedRevenue = thisWeekBookings
    .filter((b) => b.status === "confirmed")
    .reduce((sum, b) => sum + b.services.price, 0);

  const upcomingBookings = allBookings.filter(
    (b) => b.date >= todayStr && b.status !== "cancelled"
  );

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-gray-500">Welcome back, {user.name}</p>

        <StatsOverview
          totalThisWeek={thisWeekBookings.length}
          revenue={confirmedRevenue}
          nextAppointment={upcomingBookings[0] || null}
        />

        <BookingList bookings={allBookings} />
      </div>
    </main>
  );
}
