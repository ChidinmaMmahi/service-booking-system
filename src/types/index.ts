export type BookingStatus = "pending" | "confirmed" | "cancelled";

// ---- Database row types (match Supabase column names) ----

export type User = {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string;
  timezone: string;
  created_at: string;
};

export type Service = {
  id: string;
  user_id: string;
  name: string;
  description: string;
  duration: number;
  price: number;
  is_active: boolean;
};

export type Availability = {
  id: string;
  user_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
};

export type Booking = {
  id: string;
  user_id: string;
  service_id: string;
  client_name: string;
  client_phone: string;
  client_email: string | null;
  date: string;
  start_time: string;
  end_time: string;
  status: BookingStatus;
  notes: string | null;
  created_at: string;
};

// ---- Joined types (when you fetch with related data) ----

export type BookingWithService = Booking & {
  services: Service;
};

// ---- API Request shapes ----

export type CreateBookingRequest = {
  serviceId: string;
  date: string;
  startTime: string;
  clientName: string;
  clientPhone: string;
  clientEmail?: string;
  notes?: string;
};

export type UpdateBookingRequest = {
  status: BookingStatus;
};

export type CreateAvailabilityRequest = {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};

export type CreateServiceRequest = {
  name: string;
  description?: string;
  duration: number;
  price: number;
};
