import type { BookingWithService } from "@/types";

type Props = {
  totalThisWeek: number;
  revenue: number;
  nextAppointment: BookingWithService | null;
};

function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

export default function StatsOverview({ totalThisWeek, revenue, nextAppointment }: Props) {
  return (
    <div className="mt-6 grid grid-cols-3 gap-4">
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <p className="text-sm text-gray-500">This week</p>
        <p className="mt-1 text-2xl font-bold">{totalThisWeek}</p>
        <p className="text-sm text-gray-400">bookings</p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <p className="text-sm text-gray-500">Revenue</p>
        <p className="mt-1 text-2xl font-bold">${revenue}</p>
        <p className="text-sm text-gray-400">confirmed</p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <p className="text-sm text-gray-500">Next up</p>
        {nextAppointment ? (
          <>
            <p className="mt-1 text-sm font-medium">{nextAppointment.client_name}</p>
            <p className="text-sm text-gray-400">{formatTime(nextAppointment.start_time)}</p>
          </>
        ) : (
          <p className="mt-1 text-sm text-gray-400">No upcoming</p>
        )}
      </div>
    </div>
  );
}
