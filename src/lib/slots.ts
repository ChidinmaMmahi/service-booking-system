import type { Availability, Booking } from "@/types";

const SLOT_INTERVAL = 30;

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function addMinutesToTime(time: string, minutes: number): string {
  return minutesToTime(timeToMinutes(time) + minutes);
}

export function generateTimeSlots(
  availability: Availability,
  serviceDuration: number,
  interval: number = SLOT_INTERVAL
): string[] {
  const slots: string[] = [];
  const startMinutes = timeToMinutes(availability.start_time);
  const endMinutes = timeToMinutes(availability.end_time);

  for (let current = startMinutes; current + serviceDuration <= endMinutes; current += interval) {
    slots.push(minutesToTime(current));
  }

  return slots;
}

function doTimesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA < endB && startB < endA;
}

export function filterAvailableSlots(
  allSlots: string[],
  serviceDuration: number,
  existingBookings: Pick<Booking, "start_time" | "end_time" | "status">[]
): string[] {
  const activeBookings = existingBookings.filter((b) => b.status !== "cancelled");

  return allSlots.filter((slotStart) => {
    const slotEnd = addMinutesToTime(slotStart, serviceDuration);

    const hasConflict = activeBookings.some((booking) =>
      doTimesOverlap(slotStart, slotEnd, booking.start_time, booking.end_time)
    );

    return !hasConflict;
  });
}

export function getAvailableSlots(
  availability: Availability,
  serviceDuration: number,
  existingBookings: Pick<Booking, "start_time" | "end_time" | "status">[]
): string[] {
  const allSlots = generateTimeSlots(availability, serviceDuration);
  return filterAvailableSlots(allSlots, serviceDuration, existingBookings);
}
