import type {
  CreateBookingRequest,
  CreateAvailabilityRequest,
  CreateServiceRequest,
} from "@/types";

export function validateBookingRequest(
  data: unknown,
):
  | { valid: true; data: CreateBookingRequest }
  | { valid: false; error: string } {
  const body = data as Record<string, unknown>;

  if (!body.serviceId || typeof body.serviceId !== "string") {
    return { valid: false, error: "serviceId is required" };
  }
  if (!body.date || typeof body.date !== "string") {
    return { valid: false, error: "date is required" };
  }
  if (!body.startTime || typeof body.startTime !== "string") {
    return { valid: false, error: "startTime is required" };
  }
  if (!body.clientName || typeof body.clientName !== "string") {
    return { valid: false, error: "clientName is required" };
  }
  if (!body.clientPhone || typeof body.clientPhone !== "string") {
    return { valid: false, error: "clientPhone is required" };
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(body.date as string)) {
    return { valid: false, error: "date must be in YYYY-MM-DD format" };
  }

  const timeRegex = /^\d{2}:\d{2}$/;
  if (!timeRegex.test(body.startTime as string)) {
    return { valid: false, error: "startTime must be in HH:MM format" };
  }

  const today = new Date().toISOString().split("T")[0];
  if ((body.date as string) < today) {
    return { valid: false, error: "Cannot book a date in the past" };
  }

  return {
    valid: true,
    data: {
      serviceId: body.serviceId as string,
      date: body.date as string,
      startTime: body.startTime as string,
      clientName: body.clientName as string,
      clientPhone: body.clientPhone as string,
      clientEmail: (body.clientEmail as string) || undefined,
      notes: (body.notes as string) || undefined,
    },
  };
}

export function validateAvailabilityRequest(
  data: unknown,
):
  | { valid: true; data: CreateAvailabilityRequest }
  | { valid: false; error: string } {
  const body = data as Record<string, unknown>;

  if (body.dayOfWeek === undefined || typeof body.dayOfWeek !== "number") {
    return { valid: false, error: "dayOfWeek is required (0-6)" };
  }
  if (body.dayOfWeek < 0 || body.dayOfWeek > 6) {
    return {
      valid: false,
      error: "dayOfWeek must be between 0 (Sunday) and 6 (Saturday)",
    };
  }
  if (!body.startTime || typeof body.startTime !== "string") {
    return { valid: false, error: "startTime is required" };
  }
  if (!body.endTime || typeof body.endTime !== "string") {
    return { valid: false, error: "endTime is required" };
  }
  if (body.startTime >= body.endTime) {
    return { valid: false, error: "startTime must be before endTime" };
  }

  return {
    valid: true,
    data: {
      dayOfWeek: body.dayOfWeek as number,
      startTime: body.startTime as string,
      endTime: body.endTime as string,
    },
  };
}

export function validateServiceRequest(
  data: unknown,
):
  | { valid: true; data: CreateServiceRequest }
  | { valid: false; error: string } {
  const body = data as Record<string, unknown>;

  if (!body.name || typeof body.name !== "string" || !body.name.trim()) {
    return { valid: false, error: "Service name is required" };
  }
  if (typeof body.duration !== "number" || body.duration <= 0) {
    return {
      valid: false,
      error: "Duration must be a positive number (minutes)",
    };
  }
  if (typeof body.price !== "number" || body.price < 0) {
    return { valid: false, error: "Price must be a number 0 or greater" };
  }

  return {
    valid: true,
    data: {
      name: body.name.trim(),
      description:
        typeof body.description === "string" ? body.description.trim() : "",
      duration: body.duration,
      price: body.price,
    },
  };
}
