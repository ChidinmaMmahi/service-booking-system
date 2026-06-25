"use client";

import { useEffect, useState } from "react";
import Spinner from "@/components/ui/Spinner";

type Props = {
  username: string;
  serviceId: string;
  date: string;
  onSelect: (time: string) => void;
};

export default function TimeSlotPicker({ username, serviceId, date, onSelect }: Props) {
  const [slots, setSlots] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchSlots() {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(
          `/api/slots/${username}?date=${date}&serviceId=${serviceId}`
        );
        if (!res.ok) {
          setError("Failed to load available times. Please try again.");
          return;
        }
        const data = await res.json();
        setSlots(data.slots || []);
      } catch {
        setError("Network error. Please check your connection.");
      } finally {
        setLoading(false);
      }
    }
    fetchSlots();
  }, [username, serviceId, date]);

  function formatTime(time: string): string {
    const [h, m] = time.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-8 justify-center text-gray-500">
        <Spinner size="sm" />
        <span className="text-sm">Loading available times...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-4 text-center">
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="rounded-lg bg-gray-50 p-6 text-center">
        <p className="text-sm text-gray-500">No available times on this date.</p>
        <p className="mt-1 text-xs text-gray-400">Try selecting a different date.</p>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-lg font-semibold">Pick a time</h2>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {slots.map((slot) => (
          <button
            key={slot}
            onClick={() => onSelect(slot)}
            className="rounded-lg border border-gray-200 bg-white p-3 text-center text-sm
                       transition hover:border-black hover:shadow-sm"
          >
            {formatTime(slot)}
          </button>
        ))}
      </div>
    </div>
  );
}
