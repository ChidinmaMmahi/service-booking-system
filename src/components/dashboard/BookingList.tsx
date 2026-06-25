"use client";

import { useState } from "react";
import type { BookingWithService } from "@/types";
import BookingCard from "./BookingCard";
import { toast } from "@/components/ui/Toast";

type Props = {
  bookings: BookingWithService[];
};

export default function BookingList({ bookings: initialBookings }: Props) {
  const [bookings, setBookings] = useState(initialBookings);
  const [filter, setFilter] = useState<"all" | "pending" | "confirmed" | "cancelled">("all");
  const [error, setError] = useState("");

  const filtered = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);

  const grouped = filtered.reduce<Record<string, BookingWithService[]>>((acc, booking) => {
    const dateKey = booking.date;
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(booking);
    return acc;
  }, {});

  async function handleUpdateStatus(id: string, status: string) {
    setError("");
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      if (res.ok) {
        const updated = await res.json();
        setBookings((prev) =>
          prev.map((b) => (b.id === id ? { ...b, status: updated.status } : b))
        );
        toast(
          status === "confirmed" ? "Booking confirmed" : "Booking cancelled",
          status === "confirmed" ? "success" : "info",
        );
      } else {
        const data = await res.json();
        const msg = data.error || "Failed to update booking. Please try again.";
        setError(msg);
        toast(msg, "error");
      }
    } catch {
      setError("Network error. Please check your connection.");
      toast("Network error. Please check your connection.", "error");
    }
  }

  return (
    <div className="mt-6">
      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600" role="alert">
          {error}
        </div>
      )}

      <div className="flex gap-2" role="tablist" aria-label="Filter bookings">
        {(["all", "pending", "confirmed", "cancelled"] as const).map((f) => (
          <button
            key={f}
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition
              ${filter === f ? "bg-black text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-6">
        {Object.entries(grouped).map(([date, dateBookings]) => (
          <div key={date}>
            <h3 className="text-sm font-medium text-gray-500">
              {new Date(date + "T00:00:00").toLocaleDateString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
              })}
            </h3>
            <div className="mt-2 space-y-2">
              {dateBookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  onUpdateStatus={handleUpdateStatus}
                />
              ))}
            </div>
          </div>
        ))}

        {filtered.length === 0 && (
          <p className="py-8 text-center text-gray-400">No bookings found.</p>
        )}
      </div>
    </div>
  );
}
