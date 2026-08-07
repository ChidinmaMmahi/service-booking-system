import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProvider } from "@/lib/auth";
import BookingList from "@/components/dashboard/BookingList";
import StatsOverview from "@/components/dashboard/StatsOverview";
import BookingLinkCard from "@/components/dashboard/BookingLinkCard";
import LogoutButton from "@/components/auth/LogoutButton";
import type { BookingWithService } from "@/types";

export default async function DashboardPage() {
  const user = await getCurrentProvider();

  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();

  const [{ data: services }, { data: availability }, { data: bookings }] =
    await Promise.all([
      supabase.from("services").select("id").eq("user_id", user.id).limit(1),
      supabase.from("availability").select("id").eq("user_id", user.id).limit(1),
      supabase
        .from("bookings")
        .select("*, services(*)")
        .eq("user_id", user.id)
        .order("date", { ascending: true })
        .order("start_time", { ascending: true }),
    ]);

  if (!services?.length || !availability?.length) {
    redirect("/onboarding");
  }

  const allBookings = (bookings || []) as BookingWithService[];

  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  const startOfWeekStr = startOfWeek.toISOString().split("T")[0];
  const todayStr = today.toISOString().split("T")[0];

  const thisWeekBookings = allBookings.filter(
    (b) => b.date >= startOfWeekStr && b.date <= todayStr,
  );

  const confirmedRevenue = thisWeekBookings
    .filter((b) => b.status === "confirmed")
    .reduce((sum, b) => sum + b.services.price, 0);

  const upcomingBookings = allBookings.filter(
    (b) => b.date >= todayStr && b.status !== "cancelled",
  );

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="mt-1 text-gray-500">Welcome back, {user.name}</p>
          </div>
          <LogoutButton />
        </div>

        <div className="mt-6">
          <BookingLinkCard
            username={user.username}
            bookingUrl={`${appUrl}/${user.username}`}
          />
        </div>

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
