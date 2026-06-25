"use client";

import { useState } from "react";
import type { BookingWithService } from "@/types";
import Button from "@/components/ui/Button";

type Props = {
  booking: BookingWithService;
  onUpdateStatus: (id: string, status: string) => Promise<void>;
};

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-green-100 text-green-800",
  cancelled: "bg-gray-100 text-gray-500",
};

function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

export default function BookingCard({ booking, onUpdateStatus }: Props) {
  const [loading, setLoading] = useState<string | null>(null);

  async function handleAction(status: string) {
    setLoading(status);
    await onUpdateStatus(booking.id, status);
    setLoading(null);
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-medium text-gray-900">{booking.client_name}</p>
          <p className="text-sm text-gray-500">{booking.services.name}</p>
          <p className="text-sm text-gray-400">
            {formatTime(booking.start_time)} – {formatTime(booking.end_time)}
          </p>
          {booking.client_phone && (
            <p className="mt-1 text-sm text-gray-400">{booking.client_phone}</p>
          )}
          {booking.notes && (
            <p className="mt-1 text-sm italic text-gray-400">&quot;{booking.notes}&quot;</p>
          )}
        </div>

        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[booking.status]}`}
        >
          {booking.status}
        </span>
      </div>

      {booking.status !== "cancelled" && (
        <div className="mt-3 flex gap-2">
          {booking.status === "pending" && (
            <Button
              variant="primary"
              loading={loading === "confirmed"}
              disabled={loading !== null}
              onClick={() => handleAction("confirmed")}
              className="text-xs bg-green-600 hover:bg-green-700"
            >
              Confirm
            </Button>
          )}
          <Button
            variant="danger"
            loading={loading === "cancelled"}
            disabled={loading !== null}
            onClick={() => handleAction("cancelled")}
            className="text-xs"
          >
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}
