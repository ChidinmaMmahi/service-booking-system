"use client";

import { useState } from "react";
import type { Service } from "@/types";
import Button from "@/components/ui/Button";

type Props = {
  service: Service;
  date: string;
  time: string;
  clientInfo: {
    clientName: string;
    clientPhone: string;
    clientEmail: string;
    notes: string;
  };
  onConfirm: () => Promise<void>;
};

export default function BookingSummary({ service, date, time, clientInfo, onConfirm }: Props) {
  const [submitting, setSubmitting] = useState(false);

  function formatDate(dateStr: string) {
    return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }

  function formatTime(t: string) {
    const [h, m] = t.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
  }

  async function handleConfirm() {
    setSubmitting(true);
    await onConfirm();
    setSubmitting(false);
  }

  return (
    <div>
      <h2 className="text-lg font-semibold">Confirm your booking</h2>
      <div className="mt-4 space-y-3 rounded-lg border border-gray-200 bg-white p-4">
        <div>
          <p className="text-sm text-gray-500">Service</p>
          <p className="font-medium">{service.name}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Date</p>
          <p className="font-medium">{formatDate(date)}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Time</p>
          <p className="font-medium">{formatTime(time)}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Duration</p>
          <p className="font-medium">{service.duration} minutes</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Price</p>
          <p className="font-medium">${service.price}</p>
        </div>
        <hr />
        <div>
          <p className="text-sm text-gray-500">Name</p>
          <p className="font-medium">{clientInfo.clientName}</p>
        </div>
        <div>
          <p className="text-sm text-gray-500">Phone</p>
          <p className="font-medium">{clientInfo.clientPhone}</p>
        </div>
        {clientInfo.notes && (
          <div>
            <p className="text-sm text-gray-500">Notes</p>
            <p className="font-medium">{clientInfo.notes}</p>
          </div>
        )}
      </div>

      <Button
        onClick={handleConfirm}
        loading={submitting}
        className="mt-4 w-full"
      >
        Confirm Booking
      </Button>
    </div>
  );
}
