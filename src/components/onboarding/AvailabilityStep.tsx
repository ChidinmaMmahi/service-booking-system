"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import type { Availability } from "@/types";

const DAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 0, label: "Sunday" },
] as const;

type DaySchedule = {
  enabled: boolean;
  startTime: string;
  endTime: string;
};

type Props = {
  initialAvailability: Availability[];
  onComplete: () => void;
  onBack?: () => void;
};

function buildInitialSchedule(existing: Availability[]): Record<number, DaySchedule> {
  const schedule: Record<number, DaySchedule> = {};
  for (const day of DAYS) {
    const found = existing.find((a) => a.day_of_week === day.value);
    schedule[day.value] = found
      ? { enabled: true, startTime: found.start_time, endTime: found.end_time }
      : { enabled: false, startTime: "09:00", endTime: "17:00" };
  }
  return schedule;
}

export default function AvailabilityStep({
  initialAvailability,
  onComplete,
  onBack,
}: Props) {
  const [schedule, setSchedule] = useState(() => buildInitialSchedule(initialAvailability));
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function toggleDay(day: number) {
    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], enabled: !prev[day].enabled },
    }));
    setError("");
  }

  function updateTime(day: number, field: "startTime" | "endTime", value: string) {
    setSchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  }

  async function handleContinue() {
    const selected = DAYS.filter((d) => schedule[d.value].enabled).map((d) => ({
      dayOfWeek: d.value,
      startTime: schedule[d.value].startTime,
      endTime: schedule[d.value].endTime,
    }));

    if (selected.length === 0) {
      setError("Select at least one day you are available");
      return;
    }

    for (const day of selected) {
      if (day.startTime >= day.endTime) {
        setError("Start time must be before end time for each day");
        return;
      }
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schedule: selected }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save availability");
        setLoading(false);
        return;
      }

      onComplete();
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">When are you available?</h2>
        <p className="mt-1 text-sm text-gray-500">
          Clients can only book on these days and times
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600" role="alert">
          {error}
        </div>
      )}

      <div className="space-y-3">
        {DAYS.map((day) => {
          const daySchedule = schedule[day.value];
          return (
            <div
              key={day.value}
              className={`rounded-lg border p-3 ${
                daySchedule.enabled ? "border-gray-300 bg-white" : "border-gray-200 bg-gray-50"
              }`}
            >
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={daySchedule.enabled}
                  onChange={() => toggleDay(day.value)}
                  className="h-4 w-4 rounded border-gray-300"
                />
                <span className="text-sm font-medium text-gray-900">{day.label}</span>
              </label>

              {daySchedule.enabled && (
                <div className="mt-3 flex items-center gap-2 pl-7">
                  <input
                    type="time"
                    value={daySchedule.startTime}
                    onChange={(e) => updateTime(day.value, "startTime", e.target.value)}
                    className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                  />
                  <span className="text-sm text-gray-400">to</span>
                  <input
                    type="time"
                    value={daySchedule.endTime}
                    onChange={(e) => updateTime(day.value, "endTime", e.target.value)}
                    className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm"
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex gap-3">
        {onBack && (
          <Button type="button" variant="secondary" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="button" loading={loading} onClick={handleContinue}>
          Continue
        </Button>
      </div>
    </div>
  );
}
