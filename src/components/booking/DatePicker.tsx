"use client";

import { useState } from "react";

type Props = {
  availableDays: number[]; // [1, 2, 3, 4, 5] = Mon-Fri
  onSelect: (date: string) => void;
};

export default function DatePicker({ availableDays, onSelect }: Props) {
  const [selectedDate, setSelectedDate] = useState("");

  const dates: { label: string; value: string }[] = [];
  const today = new Date();

  for (let i = 1; i <= 30; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);

    if (availableDays.includes(d.getDay())) {
      dates.push({
        label: d.toLocaleDateString("en-US", {
          weekday: "short",
          month: "short",
          day: "numeric",
        }),
        value: d.toISOString().split("T")[0],
      });
    }
  }

  function handleSelect(value: string) {
    setSelectedDate(value);
    onSelect(value);
  }

  return (
    <div>
      <h2 className="text-lg font-semibold">Pick a date</h2>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {dates.map((date) => (
          <button
            key={date.value}
            onClick={() => handleSelect(date.value)}
            className={`rounded-lg border p-3 text-center text-sm transition
              ${
                selectedDate === date.value
                  ? "border-black bg-black text-white"
                  : "border-gray-200 bg-white hover:border-gray-400"
              }`}
          >
            {date.label}
          </button>
        ))}
      </div>
    </div>
  );
}
