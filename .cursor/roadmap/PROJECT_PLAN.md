# PROJECT PLAN — WhatsApp-Integrated Booking System

---

## 1. Overview

This project is a booking system designed for service-based businesses — lash techs, hairstylists, barbers, nail artists, and similar professionals. It allows clients to book appointments through a public-facing page, and notifies the service provider via WhatsApp.

Each provider gets a unique booking link (e.g., `/chidinma`), where clients can browse services, pick a date and time, and submit a booking. The provider receives a WhatsApp message with the booking details and can confirm, cancel, or reschedule from a private dashboard.

The goal is simplicity: no app downloads for clients, no complex setup for providers. Just a link, a form, and a WhatsApp notification.

---

## 2. Tech Stack

| Layer        | Technology                          |
| ------------ | ----------------------------------- |
| Framework    | Next.js (App Router)                |
| Styling      | Tailwind CSS                        |
| Language     | TypeScript                          |
| Database     | Supabase (PostgreSQL + dashboard)   |
| Auth         | Supabase Auth (built-in)            |
| Messaging    | WhatsApp Business API (or Twilio)   |
| Deployment   | Vercel (recommended)                |

### Why Supabase?

- **Zero database setup** — create a project on supabase.com, get a database instantly
- **Visual table editor** — see and edit your data in the browser like a spreadsheet
- **Simple queries** — `supabase.from("bookings").select()` reads like English
- **Auth built in** — toggle on email/password or Google login, no extra libraries
- **Free tier** — generous limits, no credit card required to start
- **Real PostgreSQL** — you learn real SQL skills that transfer everywhere

---

## 3. Development Phases

Every phase builds on the one before it. Do not skip ahead. The order is intentional: **data first, then logic, then UI**.

---

### PHASE 1: Data Modeling

**Goal:** Define the shape of all data before writing any logic.

Before building anything, decide what data the system needs to store. This phase produces your database tables.

#### Setup Steps

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Copy your project URL and anon key from Settings → API
3. Create a `.env.local` file in your project root (never commit this file)
4. Create your tables using the SQL Editor in the Supabase dashboard

#### Models

**users** (the service provider)

| Column        | Type         | Notes                              |
| ------------- | ------------ | ---------------------------------- |
| id            | uuid         | Primary key, auto-generated        |
| name          | text         | Display name                       |
| username      | text         | URL slug — must be unique          |
| email         | text         | Login / contact                    |
| phone         | text         | WhatsApp number (with country code)|
| timezone      | text         | e.g., "Africa/Lagos"              |
| created_at    | timestamptz  | Auto-generated                     |

**services** (what the provider offers)

| Column        | Type         | Notes                              |
| ------------- | ------------ | ---------------------------------- |
| id            | uuid         | Primary key, auto-generated        |
| user_id       | uuid         | Foreign key → users                |
| name          | text         | e.g., "Classic Lash Set"          |
| description   | text         | Optional — short summary           |
| duration      | int4         | In minutes (e.g., 60, 90)         |
| price         | float8       | In the provider's currency         |
| is_active     | boolean      | Default true. Can be hidden        |

**availability** (when the provider is open)

| Column        | Type         | Notes                              |
| ------------- | ------------ | ---------------------------------- |
| id            | uuid         | Primary key, auto-generated        |
| user_id       | uuid         | Foreign key → users                |
| day_of_week   | int4         | 0 = Sunday, 6 = Saturday          |
| start_time    | text         | e.g., "09:00" (24h format)        |
| end_time      | text         | e.g., "17:00"                     |

**bookings** (a client's appointment)

| Column        | Type         | Notes                              |
| ------------- | ------------ | ---------------------------------- |
| id            | uuid         | Primary key, auto-generated        |
| user_id       | uuid         | Foreign key → users (the provider) |
| service_id    | uuid         | Foreign key → services             |
| client_name   | text         | Entered by client at booking time  |
| client_phone  | text         | Client's phone number              |
| client_email  | text         | Optional                           |
| date          | date         | The appointment date               |
| start_time    | text         | e.g., "10:00"                     |
| end_time      | text         | Calculated from start_time + duration|
| status        | text         | "pending" / "confirmed" / "cancelled" |
| notes         | text         | Optional message from client       |
| created_at    | timestamptz  | Auto-generated                     |

#### Code Implementation

**`.env.local`** — Environment variables (do NOT commit this)

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

**SQL to create tables** — Run this in the Supabase SQL Editor

```sql
-- 1. Users table
create table users (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  username text not null unique,
  email text not null unique,
  phone text not null,
  timezone text default 'Africa/Lagos',
  created_at timestamptz default now()
);

-- 2. Services table
create table services (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id) on delete cascade not null,
  name text not null,
  description text default '',
  duration int not null,            -- in minutes
  price float not null,
  is_active boolean default true
);

-- 3. Availability table
create table availability (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id) on delete cascade not null,
  day_of_week int not null check (day_of_week >= 0 and day_of_week <= 6),
  start_time text not null,
  end_time text not null,
  unique(user_id, day_of_week)     -- one entry per day per user
);

-- 4. Bookings table
create table bookings (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references users(id) on delete cascade not null,
  service_id uuid references services(id) on delete cascade not null,
  client_name text not null,
  client_phone text not null,
  client_email text default '',
  date date not null,
  start_time text not null,
  end_time text not null,
  status text default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  notes text default '',
  created_at timestamptz default now()
);

-- 5. Enable Row Level Security (RLS) on all tables
alter table users enable row level security;
alter table services enable row level security;
alter table availability enable row level security;
alter table bookings enable row level security;

-- 6. Public read policies (clients need to see services and availability)
create policy "Anyone can view users" on users for select using (true);
create policy "Anyone can view active services" on services for select using (is_active = true);
create policy "Anyone can view availability" on availability for select using (true);

-- 7. Public insert policy for bookings (clients create bookings)
create policy "Anyone can create bookings" on bookings for insert with check (true);

-- 8. Authenticated policies (providers manage their own data)
create policy "Users can update own data" on users for update using (auth.uid()::text = id::text);
create policy "Users can manage own services" on services for all using (auth.uid()::text = user_id::text);
create policy "Users can manage own availability" on availability for all using (auth.uid()::text = user_id::text);
create policy "Users can view own bookings" on bookings for select using (auth.uid()::text = user_id::text);
create policy "Users can update own bookings" on bookings for update using (auth.uid()::text = user_id::text);
```

**`/types/index.ts`** — Shared TypeScript types

```ts
// ---- Enums ----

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
  duration: number; // in minutes
  price: number;
  is_active: boolean;
};

export type Availability = {
  id: string;
  user_id: string;
  day_of_week: number; // 0 = Sunday, 6 = Saturday
  start_time: string;  // "09:00"
  end_time: string;    // "17:00"
};

export type Booking = {
  id: string;
  user_id: string;
  service_id: string;
  client_name: string;
  client_phone: string;
  client_email: string;
  date: string;        // "2026-04-20"
  start_time: string;  // "10:00"
  end_time: string;    // "11:00"
  status: BookingStatus;
  notes: string;
  created_at: string;
};

// ---- Joined types (when you fetch with related data) ----

export type BookingWithService = Booking & {
  services: Service; // Supabase names the join after the table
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
  userId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
};
```

**`/lib/supabase.ts`** — Supabase client setup

```ts
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

> **Install the Supabase package:**
> ```bash
> npm install @supabase/supabase-js
> ```

#### Deliverable

Tables created in Supabase (visible in the dashboard), TypeScript types, and a working Supabase client. You should be able to open the Supabase table editor and see your empty tables. Nothing else yet — no routes, no pages.

---

### PHASE 2: Backend API

**Goal:** Create the API routes that read and write data. These routes are the engine of the app. All UI will call these — so they must work correctly before any page is built.

#### Routes

**POST /api/bookings**

- Receives: serviceId, date, startTime, clientName, clientPhone, clientEmail (optional), notes (optional)
- Does:
  1. Validates that the service exists and is active
  2. Validates that the requested time slot is within the provider's availability
  3. Checks that no existing booking overlaps the requested slot
  4. Creates the booking with status "pending"
  5. Returns the created booking
- Errors: 400 for validation failures, 409 for time conflicts

**GET /api/bookings**

- Receives: userId (query param), optional date range filters
- Does:
  1. Fetches all bookings for the given provider
  2. Supports filtering by status ("pending", "confirmed", "cancelled")
  3. Returns bookings sorted by date (soonest first)
- Auth: This route should be protected — only the provider can see their own bookings

**PATCH /api/bookings/[id]**

- Receives: status (e.g., "confirmed" or "cancelled")
- Does:
  1. Updates the booking status
  2. Returns the updated booking
- Auth: Only the provider who owns the booking

**POST /api/availability**

- Receives: userId, dayOfWeek, startTime, endTime
- Does:
  1. Creates or updates availability for a specific day
  2. Validates that startTime is before endTime
  3. Returns the saved availability
- Auth: Only the provider can set their own availability

**GET /api/availability/[username]**

- Receives: username (path param)
- Does:
  1. Looks up the user by username
  2. Returns all availability entries for that user
- Auth: Public — clients need this to see open slots

**GET /api/services/[username]**

- Receives: username (path param)
- Does:
  1. Looks up the user by username
  2. Returns all active services for that user
- Auth: Public — clients need this to browse services

#### Code Implementation

**`/lib/validation.ts`** — Input validation helpers

```ts
import type { CreateBookingRequest, CreateAvailabilityRequest } from "@/types";

export function validateBookingRequest(
  data: unknown
): { valid: true; data: CreateBookingRequest } | { valid: false; error: string } {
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

  // Validate date format (YYYY-MM-DD)
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(body.date as string)) {
    return { valid: false, error: "date must be in YYYY-MM-DD format" };
  }

  // Validate time format (HH:MM)
  const timeRegex = /^\d{2}:\d{2}$/;
  if (!timeRegex.test(body.startTime as string)) {
    return { valid: false, error: "startTime must be in HH:MM format" };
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
  data: unknown
): { valid: true; data: CreateAvailabilityRequest } | { valid: false; error: string } {
  const body = data as Record<string, unknown>;

  if (!body.userId || typeof body.userId !== "string") {
    return { valid: false, error: "userId is required" };
  }
  if (body.dayOfWeek === undefined || typeof body.dayOfWeek !== "number") {
    return { valid: false, error: "dayOfWeek is required (0-6)" };
  }
  if (body.dayOfWeek < 0 || body.dayOfWeek > 6) {
    return { valid: false, error: "dayOfWeek must be between 0 (Sunday) and 6 (Saturday)" };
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
      userId: body.userId as string,
      dayOfWeek: body.dayOfWeek as number,
      startTime: body.startTime as string,
      endTime: body.endTime as string,
    },
  };
}
```

**`/app/api/bookings/route.ts`** — POST and GET bookings

```ts
import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { validateBookingRequest } from "@/lib/validation";
import { addMinutesToTime } from "@/lib/slots";

// POST /api/bookings — Create a new booking
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = validateBookingRequest(body);

    if (!result.valid) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    const { serviceId, date, startTime, clientName, clientPhone, clientEmail, notes } =
      result.data;

    // 1. Validate service exists and is active
    const { data: service, error: serviceError } = await supabase
      .from("services")
      .select("*, users(*)")
      .eq("id", serviceId)
      .eq("is_active", true)
      .single();

    if (serviceError || !service) {
      return Response.json({ error: "Service not found or inactive" }, { status: 400 });
    }

    // 2. Calculate end time from service duration
    const endTime = addMinutesToTime(startTime, service.duration);

    // 3. Check provider availability for that day of week
    const bookingDate = new Date(date);
    const dayOfWeek = bookingDate.getUTCDay();

    const { data: availability } = await supabase
      .from("availability")
      .select()
      .eq("user_id", service.user_id)
      .eq("day_of_week", dayOfWeek)
      .single();

    if (!availability) {
      return Response.json(
        { error: "Provider is not available on this day" },
        { status: 400 }
      );
    }

    if (startTime < availability.start_time || endTime > availability.end_time) {
      return Response.json(
        { error: "Requested time is outside provider availability" },
        { status: 400 }
      );
    }

    // 4. Check for overlapping bookings (prevent double booking)
    const { data: overlapping } = await supabase
      .from("bookings")
      .select()
      .eq("user_id", service.user_id)
      .eq("date", date)
      .neq("status", "cancelled")
      .lt("start_time", endTime)
      .gt("end_time", startTime)
      .limit(1);

    if (overlapping && overlapping.length > 0) {
      return Response.json(
        { error: "This time slot is already booked" },
        { status: 409 }
      );
    }

    // 5. Create the booking
    const { data: booking, error: bookingError } = await supabase
      .from("bookings")
      .insert({
        user_id: service.user_id,
        service_id: serviceId,
        client_name: clientName,
        client_phone: clientPhone,
        client_email: clientEmail || "",
        date,
        start_time: startTime,
        end_time: endTime,
        status: "pending",
        notes: notes || "",
      })
      .select("*, services(*)")
      .single();

    if (bookingError) {
      console.error("Error creating booking:", bookingError);
      return Response.json({ error: "Failed to create booking" }, { status: 500 });
    }

    return Response.json(booking, { status: 201 });
  } catch (error) {
    console.error("Error creating booking:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}

// GET /api/bookings — List bookings for a provider
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");
    const status = searchParams.get("status");

    if (!userId) {
      return Response.json({ error: "userId is required" }, { status: 400 });
    }

    let query = supabase
      .from("bookings")
      .select("*, services(*)")
      .eq("user_id", userId)
      .order("date", { ascending: true })
      .order("start_time", { ascending: true });

    if (status) {
      query = query.eq("status", status);
    }

    const { data: bookings, error } = await query;

    if (error) {
      console.error("Error fetching bookings:", error);
      return Response.json({ error: "Failed to fetch bookings" }, { status: 500 });
    }

    return Response.json(bookings);
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

**`/app/api/bookings/[id]/route.ts`** — PATCH booking status

```ts
import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import type { RouteContext } from "next";

// PATCH /api/bookings/[id] — Update booking status
export async function PATCH(
  request: NextRequest,
  { params }: RouteContext<"/api/bookings/[id]">
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { status } = body;

    if (!status || !["pending", "confirmed", "cancelled"].includes(status)) {
      return Response.json(
        { error: "status must be 'pending', 'confirmed', or 'cancelled'" },
        { status: 400 }
      );
    }

    const { data: updated, error } = await supabase
      .from("bookings")
      .update({ status })
      .eq("id", id)
      .select("*, services(*)")
      .single();

    if (error) {
      return Response.json({ error: "Booking not found" }, { status: 404 });
    }

    return Response.json(updated);
  } catch (error) {
    console.error("Error updating booking:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

**`/app/api/availability/route.ts`** — POST availability

```ts
import { NextRequest } from "next/server";
import { supabase } from "@/lib/supabase";
import { validateAvailabilityRequest } from "@/lib/validation";

// POST /api/availability — Create or update availability
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const result = validateAvailabilityRequest(body);

    if (!result.valid) {
      return Response.json({ error: result.error }, { status: 400 });
    }

    const { userId, dayOfWeek, startTime, endTime } = result.data;

    // Upsert: create if doesn't exist, update if it does
    const { data: availability, error } = await supabase
      .from("availability")
      .upsert(
        {
          user_id: userId,
          day_of_week: dayOfWeek,
          start_time: startTime,
          end_time: endTime,
        },
        { onConflict: "user_id,day_of_week" }
      )
      .select()
      .single();

    if (error) {
      console.error("Error saving availability:", error);
      return Response.json({ error: "Failed to save availability" }, { status: 500 });
    }

    return Response.json(availability, { status: 201 });
  } catch (error) {
    console.error("Error saving availability:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

**`/app/api/availability/[username]/route.ts`** — GET availability by username

```ts
import type { RouteContext } from "next";
import { supabase } from "@/lib/supabase";

// GET /api/availability/[username] — Public: get provider availability
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/availability/[username]">
) {
  try {
    const { username } = await params;

    // Look up user by username
    const { data: user } = await supabase
      .from("users")
      .select("id")
      .eq("username", username)
      .single();

    if (!user) {
      return Response.json({ error: "Provider not found" }, { status: 404 });
    }

    // Fetch their availability
    const { data: availability, error } = await supabase
      .from("availability")
      .select()
      .eq("user_id", user.id)
      .order("day_of_week", { ascending: true });

    if (error) {
      return Response.json({ error: "Failed to fetch availability" }, { status: 500 });
    }

    return Response.json(availability);
  } catch (error) {
    console.error("Error fetching availability:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

**`/app/api/services/[username]/route.ts`** — GET services by username

```ts
import type { RouteContext } from "next";
import { supabase } from "@/lib/supabase";

// GET /api/services/[username] — Public: get active services
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/services/[username]">
) {
  try {
    const { username } = await params;

    // Look up user by username
    const { data: user } = await supabase
      .from("users")
      .select("id")
      .eq("username", username)
      .single();

    if (!user) {
      return Response.json({ error: "Provider not found" }, { status: 404 });
    }

    // Fetch their active services
    const { data: services, error } = await supabase
      .from("services")
      .select()
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (error) {
      return Response.json({ error: "Failed to fetch services" }, { status: 500 });
    }

    return Response.json(services);
  } catch (error) {
    console.error("Error fetching services:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

#### Deliverable

Working API routes that can be tested with a tool like Postman, curl, or Thunder Client. Every route should handle errors and return proper status codes. You can also verify data in the Supabase table editor after making requests.

---

### PHASE 3: Time Slot Engine

**Goal:** Build the logic that generates bookable time slots for a given day. This is the hardest part of the backend. Get it right before touching any UI.

This logic lives in `/lib` — it is not an API route itself, but it is used by the booking API and the public page.

#### Steps

1. **Generate all possible slots for a day**
   - Input: a date, the provider's availability for that day of the week, and the selected service's duration
   - Output: a list of time slots (e.g., ["09:00", "09:30", "10:00", ...])
   - Slots are generated at 30-minute intervals (or whatever interval the provider configures)
   - Each slot must fit within the availability window. A 90-minute service cannot start at 16:00 if the provider closes at 17:00

2. **Filter out unavailable slots**
   - Fetch all existing bookings for that provider on that date
   - Remove any generated slot that would overlap with an existing booking
   - Overlap means: the new booking's time range (startTime → startTime + duration) intersects with any existing booking's time range

3. **Prevent double booking**
   - When a booking is submitted, re-check availability at the moment of creation (not just at page load)
   - This handles the case where two clients are looking at the same page and try to book the same slot
   - The POST /api/bookings route already does this check (see Phase 2)

#### Code Implementation

**`/lib/slots.ts`** — Time slot generation and filtering

```ts
import type { Availability, Booking } from "@/types";

const SLOT_INTERVAL = 30; // minutes between each slot start time

/**
 * Converts "HH:MM" to total minutes since midnight.
 * "09:30" → 570
 */
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Converts total minutes since midnight to "HH:MM".
 * 570 → "09:30"
 */
export function minutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Adds minutes to a time string.
 * addMinutesToTime("09:00", 90) → "10:30"
 */
export function addMinutesToTime(time: string, minutes: number): string {
  return minutesToTime(timeToMinutes(time) + minutes);
}

/**
 * Generates all possible start times for a service on a given day,
 * based on provider availability.
 *
 * Example: availability 09:00-17:00, service 60min, interval 30min
 * → ["09:00", "09:30", "10:00", ..., "16:00"]
 *
 * "16:30" is excluded because a 60-min service starting at 16:30
 * would end at 17:30, which is after the provider's close time.
 */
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

/**
 * Checks if two time ranges overlap.
 * Two ranges [startA, endA) and [startB, endB) overlap when:
 *   startA < endB AND startB < endA
 */
function doTimesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  return startA < endB && startB < endA;
}

/**
 * Filters out slots that conflict with existing bookings.
 * Only considers non-cancelled bookings.
 */
export function filterAvailableSlots(
  allSlots: string[],
  serviceDuration: number,
  existingBookings: Pick<Booking, "start_time" | "end_time" | "status">[]
): string[] {
  const activeBookings = existingBookings.filter((b) => b.status !== "cancelled");

  return allSlots.filter((slotStart) => {
    const slotEnd = addMinutesToTime(slotStart, serviceDuration);

    // Check if this slot overlaps with any existing booking
    const hasConflict = activeBookings.some((booking) =>
      doTimesOverlap(slotStart, slotEnd, booking.start_time, booking.end_time)
    );

    return !hasConflict;
  });
}

/**
 * Main function: get all available slots for a specific date.
 * Combines generation + filtering in one call.
 */
export function getAvailableSlots(
  availability: Availability,
  serviceDuration: number,
  existingBookings: Pick<Booking, "start_time" | "end_time" | "status">[]
): string[] {
  const allSlots = generateTimeSlots(availability, serviceDuration);
  return filterAvailableSlots(allSlots, serviceDuration, existingBookings);
}
```

**`/app/api/slots/[username]/route.ts`** — API route to fetch available slots

```ts
import { NextRequest } from "next/server";
import type { RouteContext } from "next";
import { supabase } from "@/lib/supabase";
import { getAvailableSlots } from "@/lib/slots";

// GET /api/slots/[username]?date=2026-04-20&serviceId=abc123
export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/api/slots/[username]">
) {
  try {
    const { username } = await params;
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");
    const serviceId = searchParams.get("serviceId");

    if (!date || !serviceId) {
      return Response.json(
        { error: "date and serviceId are required" },
        { status: 400 }
      );
    }

    // Look up provider
    const { data: user } = await supabase
      .from("users")
      .select("id")
      .eq("username", username)
      .single();

    if (!user) {
      return Response.json({ error: "Provider not found" }, { status: 404 });
    }

    // Look up service
    const { data: service } = await supabase
      .from("services")
      .select()
      .eq("id", serviceId)
      .eq("is_active", true)
      .single();

    if (!service) {
      return Response.json({ error: "Service not found" }, { status: 404 });
    }

    // Get availability for the day of week
    const bookingDate = new Date(date);
    const dayOfWeek = bookingDate.getUTCDay();

    const { data: availability } = await supabase
      .from("availability")
      .select()
      .eq("user_id", user.id)
      .eq("day_of_week", dayOfWeek)
      .single();

    if (!availability) {
      return Response.json({ slots: [] }); // No availability = no slots
    }

    // Get existing bookings for that day
    const { data: existingBookings } = await supabase
      .from("bookings")
      .select("start_time, end_time, status")
      .eq("user_id", user.id)
      .eq("date", date)
      .neq("status", "cancelled");

    // Generate available slots
    const slots = getAvailableSlots(
      availability,
      service.duration,
      existingBookings || []
    );

    return Response.json({ slots });
  } catch (error) {
    console.error("Error fetching slots:", error);
    return Response.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

#### Deliverable

Utility functions in `/lib/slots.ts` that are tested and correct, plus an API route that exposes available slots to the frontend.

---

### PHASE 4: Public Booking Page

**Goal:** Build the client-facing booking flow. This is the first piece of real UI.

#### Route: `/[username]`

This is a dynamic route. When a client visits `/chidinma`, they see Chidinma's services and can book an appointment.

#### Flow (step by step)

The page walks the client through a multi-step process. Each step depends on the previous one.

**Step 1 — Display services** → **Step 2 — Select a date** → **Step 3 — Pick a time** → **Step 4 — Enter your info** → **Step 5 — Confirm and submit**

#### Code Implementation

**`/app/[username]/page.tsx`** — Server Component shell (fetches provider data)

```tsx
import { supabase } from "@/lib/supabase";
import { notFound } from "next/navigation";
import BookingFlow from "@/components/booking/BookingFlow";
import type { PageProps } from "next";

export default async function BookingPage({ params }: PageProps<"/[username]">) {
  const { username } = await params;

  // Fetch user
  const { data: user } = await supabase
    .from("users")
    .select("*")
    .eq("username", username)
    .single();

  if (!user) {
    notFound();
  }

  // Fetch active services
  const { data: services } = await supabase
    .from("services")
    .select()
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("name");

  // Fetch availability
  const { data: availability } = await supabase
    .from("availability")
    .select()
    .eq("user_id", user.id)
    .order("day_of_week");

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-lg px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
        <p className="mt-1 text-gray-500">Book an appointment</p>

        <BookingFlow
          username={user.username}
          services={services || []}
          availability={availability || []}
        />
      </div>
    </main>
  );
}
```

**`/components/booking/BookingFlow.tsx`** — Client Component (multi-step state machine)

```tsx
"use client";

import { useState } from "react";
import type { Service, Availability } from "@/types";
import ServiceCard from "./ServiceCard";
import DatePicker from "./DatePicker";
import TimeSlotPicker from "./TimeSlotPicker";
import ClientInfoForm from "./ClientInfoForm";
import BookingSummary from "./BookingSummary";

type Step = "service" | "date" | "time" | "info" | "confirm" | "success";

type Props = {
  username: string;
  services: Service[];
  availability: Availability[];
};

export default function BookingFlow({ username, services, availability }: Props) {
  const [step, setStep] = useState<Step>("service");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [clientInfo, setClientInfo] = useState({
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    notes: "",
  });

  // Which days of the week the provider works (for the date picker)
  const availableDays = availability.map((a) => a.day_of_week);

  function handleSelectService(service: Service) {
    setSelectedService(service);
    setStep("date");
  }

  function handleSelectDate(date: string) {
    setSelectedDate(date);
    setStep("time");
  }

  function handleSelectTime(time: string) {
    setSelectedTime(time);
    setStep("info");
  }

  function handleSubmitInfo(info: typeof clientInfo) {
    setClientInfo(info);
    setStep("confirm");
  }

  function handleBack() {
    const stepOrder: Step[] = ["service", "date", "time", "info", "confirm"];
    const currentIndex = stepOrder.indexOf(step);
    if (currentIndex > 0) {
      setStep(stepOrder[currentIndex - 1]);
    }
  }

  async function handleConfirm() {
    if (!selectedService) return;

    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        serviceId: selectedService.id,
        date: selectedDate,
        startTime: selectedTime,
        ...clientInfo,
      }),
    });

    if (res.ok) {
      setStep("success");
    } else {
      const data = await res.json();
      alert(data.error || "Something went wrong. Please try again.");
    }
  }

  return (
    <div className="mt-6">
      {/* Step progress bar */}
      {step !== "success" && (
        <div className="mb-6 flex gap-1">
          {["service", "date", "time", "info", "confirm"].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded ${
                s === step ? "bg-black" : "bg-gray-200"
              }`}
            />
          ))}
        </div>
      )}

      {/* Back button */}
      {step !== "service" && step !== "success" && (
        <button onClick={handleBack} className="mb-4 text-sm text-gray-500 hover:text-gray-700">
          &larr; Back
        </button>
      )}

      {/* Step 1: Choose a service */}
      {step === "service" && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Choose a service</h2>
          {services.map((service) => (
            <ServiceCard
              key={service.id}
              service={service}
              onSelect={() => handleSelectService(service)}
            />
          ))}
        </div>
      )}

      {/* Step 2: Pick a date */}
      {step === "date" && (
        <DatePicker availableDays={availableDays} onSelect={handleSelectDate} />
      )}

      {/* Step 3: Pick a time */}
      {step === "time" && selectedService && (
        <TimeSlotPicker
          username={username}
          serviceId={selectedService.id}
          date={selectedDate}
          onSelect={handleSelectTime}
        />
      )}

      {/* Step 4: Enter your details */}
      {step === "info" && <ClientInfoForm onSubmit={handleSubmitInfo} />}

      {/* Step 5: Confirm */}
      {step === "confirm" && selectedService && (
        <BookingSummary
          service={selectedService}
          date={selectedDate}
          time={selectedTime}
          clientInfo={clientInfo}
          onConfirm={handleConfirm}
        />
      )}

      {/* Success */}
      {step === "success" && (
        <div className="rounded-lg bg-green-50 p-6 text-center">
          <h2 className="text-xl font-bold text-green-800">Booking submitted!</h2>
          <p className="mt-2 text-green-700">
            You&apos;ll receive a WhatsApp confirmation shortly.
          </p>
        </div>
      )}
    </div>
  );
}
```

**`/components/booking/ServiceCard.tsx`**

```tsx
import type { Service } from "@/types";

type Props = {
  service: Service;
  onSelect: () => void;
};

export default function ServiceCard({ service, onSelect }: Props) {
  return (
    <button
      onClick={onSelect}
      className="w-full rounded-lg border border-gray-200 bg-white p-4 text-left
                 transition hover:border-black hover:shadow-sm"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium text-gray-900">{service.name}</h3>
          {service.description && (
            <p className="mt-1 text-sm text-gray-500">{service.description}</p>
          )}
          <p className="mt-1 text-sm text-gray-400">{service.duration} min</p>
        </div>
        <span className="text-lg font-semibold">${service.price}</span>
      </div>
    </button>
  );
}
```

**`/components/booking/DatePicker.tsx`**

```tsx
"use client";

import { useState } from "react";

type Props = {
  availableDays: number[]; // [1, 2, 3, 4, 5] = Mon–Fri
  onSelect: (date: string) => void;
};

export default function DatePicker({ availableDays, onSelect }: Props) {
  const [selectedDate, setSelectedDate] = useState("");

  // Generate next 30 days, filtered to available days only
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
```

**`/components/booking/TimeSlotPicker.tsx`**

```tsx
"use client";

import { useEffect, useState } from "react";

type Props = {
  username: string;
  serviceId: string;
  date: string;
  onSelect: (time: string) => void;
};

export default function TimeSlotPicker({ username, serviceId, date, onSelect }: Props) {
  const [slots, setSlots] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSlots() {
      setLoading(true);
      const res = await fetch(
        `/api/slots/${username}?date=${date}&serviceId=${serviceId}`
      );
      const data = await res.json();
      setSlots(data.slots || []);
      setLoading(false);
    }
    fetchSlots();
  }, [username, serviceId, date]);

  // Convert "14:00" → "2:00 PM"
  function formatTime(time: string): string {
    const [h, m] = time.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    const hour = h % 12 || 12;
    return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
  }

  if (loading) {
    return <p className="text-gray-500">Loading available times...</p>;
  }

  if (slots.length === 0) {
    return <p className="text-gray-500">No available times on this date.</p>;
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
```

**`/components/booking/ClientInfoForm.tsx`**

```tsx
"use client";

import { useState } from "react";

type ClientInfo = {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  notes: string;
};

type Props = {
  onSubmit: (info: ClientInfo) => void;
};

export default function ClientInfoForm({ onSubmit }: Props) {
  const [form, setForm] = useState<ClientInfo>({
    clientName: "",
    clientPhone: "",
    clientEmail: "",
    notes: "",
  });

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.clientName.trim() || !form.clientPhone.trim()) return;
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-lg font-semibold">Your details</h2>

      <div>
        <label className="block text-sm font-medium text-gray-700">Name *</label>
        <input
          name="clientName"
          value={form.clientName}
          onChange={handleChange}
          required
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                     focus:border-black focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Phone number *</label>
        <input
          name="clientPhone"
          value={form.clientPhone}
          onChange={handleChange}
          type="tel"
          required
          placeholder="+234..."
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                     focus:border-black focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Email (optional)</label>
        <input
          name="clientEmail"
          value={form.clientEmail}
          onChange={handleChange}
          type="email"
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                     focus:border-black focus:outline-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">Notes (optional)</label>
        <textarea
          name="notes"
          value={form.notes}
          onChange={handleChange}
          rows={3}
          placeholder="Any special requests..."
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm
                     focus:border-black focus:outline-none"
        />
      </div>

      <button
        type="submit"
        className="w-full rounded-lg bg-black py-3 text-sm font-medium text-white
                   transition hover:bg-gray-800"
      >
        Continue
      </button>
    </form>
  );
}
```

**`/components/booking/BookingSummary.tsx`**

```tsx
"use client";

import { useState } from "react";
import type { Service } from "@/types";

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

      <button
        onClick={handleConfirm}
        disabled={submitting}
        className="mt-4 w-full rounded-lg bg-black py-3 text-sm font-medium text-white
                   transition hover:bg-gray-800 disabled:opacity-50"
      >
        {submitting ? "Booking..." : "Confirm Booking"}
      </button>
    </div>
  );
}
```

#### Design notes

- This page must work well on mobile — most clients will open the link from WhatsApp or Instagram
- Use Tailwind for styling — keep it clean and simple
- The multi-step flow is managed with client-side state (useState) — no form library needed

#### Deliverable

A fully functional public booking page that creates real bookings in the database. You can verify bookings appear in the Supabase table editor after submission.

---

### PHASE 5: Booking Flow + WhatsApp Integration

**Goal:** After a booking is saved, send a WhatsApp message to the provider.

#### Order of operations (this matters)

1. **Save the booking to the database first** — the booking must exist before any notification is sent. If the WhatsApp message fails, the booking is still recorded.
2. **Set status to "pending"** — the provider has not confirmed yet.
3. **Send a WhatsApp message to the provider** containing:
   - Client name
   - Service booked
   - Date and time
   - Client phone number
   - A link to the dashboard to confirm or cancel
4. **Optionally send a confirmation message to the client** — "Your booking with [provider] on [date] at [time] has been received."

#### WhatsApp integration options

- **Twilio WhatsApp API** — most common, well-documented, paid per message
- **WhatsApp Business Cloud API (Meta)** — free tier available, more setup required
- **Simple fallback** — generate a `wa.me` link that pre-fills a message (no API needed, but requires manual action from the provider)

Start with the simple fallback (wa.me link) to keep things moving. Upgrade to a full API integration later.

#### Code Implementation

**`/lib/whatsapp.ts`** — WhatsApp message formatting and sending

```ts
import type { Booking, Service } from "@/types";

/**
 * Formats a date string into a readable format.
 * "2026-04-20" → "Monday, April 20, 2026"
 */
function formatDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Formats "14:00" → "2:00 PM"
 */
function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

/**
 * Builds the WhatsApp message for a new booking notification to the provider.
 */
export function buildProviderMessage(
  booking: Booking,
  service: Service,
  dashboardUrl: string
): string {
  return [
    `New booking received!`,
    ``,
    `Client: ${booking.client_name}`,
    `Phone: ${booking.client_phone}`,
    `Service: ${service.name}`,
    `Date: ${formatDate(booking.date)}`,
    `Time: ${formatTime(booking.start_time)} - ${formatTime(booking.end_time)}`,
    ``,
    `Manage this booking:`,
    dashboardUrl,
  ].join("\n");
}

/**
 * Builds the WhatsApp message for a booking confirmation to the client.
 */
export function buildClientMessage(
  booking: Booking,
  service: Service,
  providerName: string
): string {
  return [
    `Hi ${booking.client_name}!`,
    ``,
    `Your booking with ${providerName} has been received.`,
    ``,
    `Service: ${service.name}`,
    `Date: ${formatDate(booking.date)}`,
    `Time: ${formatTime(booking.start_time)}`,
    ``,
    `Status: Pending confirmation`,
    `You'll be notified once confirmed.`,
  ].join("\n");
}

/**
 * Generates a wa.me link that opens WhatsApp with a pre-filled message.
 * This is the simple fallback — no API key needed.
 *
 * @param phone - Phone number with country code, no spaces/dashes (e.g., "2348012345678")
 * @param message - The pre-filled message text
 */
export function generateWhatsAppLink(phone: string, message: string): string {
  const cleanPhone = phone.replace(/\D/g, "");
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
}

/**
 * Sends a WhatsApp message via Twilio.
 * Only use this when you have a Twilio account set up.
 * Falls back gracefully if env vars are not configured.
 */
export async function sendWhatsAppMessage(
  to: string,
  message: string
): Promise<{ success: boolean; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_WHATSAPP_FROM;

  // If Twilio is not configured, skip silently
  if (!accountSid || !authToken || !fromNumber) {
    console.log("Twilio not configured — skipping WhatsApp notification");
    return { success: false, error: "Twilio not configured" };
  }

  const cleanTo = to.replace(/\D/g, "");

  try {
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          To: `whatsapp:+${cleanTo}`,
          From: `whatsapp:${fromNumber}`,
          Body: message,
        }),
      }
    );

    if (!res.ok) {
      const error = await res.text();
      console.error("Twilio error:", error);
      return { success: false, error };
    }

    return { success: true };
  } catch (error) {
    console.error("WhatsApp send failed:", error);
    return { success: false, error: String(error) };
  }
}
```

**Update to `/app/api/bookings/route.ts`** — Add WhatsApp notification after booking creation

Add this after the booking is created in the POST handler (after `return Response.json(booking, { status: 201 })`):

```ts
// ... replace the final return in POST handler with this:

// 6. Send WhatsApp notification to provider (fire-and-forget)
const dashboardUrl = `${process.env.NEXT_PUBLIC_APP_URL}/dashboard`;
const message = buildProviderMessage(
  booking,
  service,
  dashboardUrl
);

// Import at the top of the file:
// import { buildProviderMessage, sendWhatsAppMessage } from "@/lib/whatsapp";

// Don't await — the booking is already saved, notification is best-effort
sendWhatsAppMessage(service.users.phone, message).catch((err) => {
  console.error("Failed to send WhatsApp notification:", err);
});

return Response.json(booking, { status: 201 });
```

#### Deliverable

A working notification system that fires after every new booking. The booking is never lost, even if the notification fails.

---

### PHASE 6: Provider Dashboard

**Goal:** Give the provider a private page to manage their bookings.

#### Route: `/dashboard`

This page is protected — only the logged-in provider can access it.

#### Features

**Booking list**
- Show all bookings grouped by date (today, upcoming, past)
- Each booking shows: client name, service, time, status
- Color-code by status: pending (yellow), confirmed (green), cancelled (red/grey)

**Actions per booking**
- **Confirm** — changes status to "confirmed", optionally notifies client via WhatsApp
- **Cancel** — changes status to "cancelled", optionally notifies client
- **Reschedule** — opens a flow to pick a new date/time, updates the booking, notifies client

**Quick stats (optional, nice to have)**
- Total bookings this week
- Revenue this week (sum of service prices for confirmed bookings)
- Next upcoming appointment

#### Code Implementation

**`/app/dashboard/page.tsx`** — Server Component (fetches bookings)

```tsx
import { supabase } from "@/lib/supabase";
import BookingList from "@/components/dashboard/BookingList";
import StatsOverview from "@/components/dashboard/StatsOverview";
import type { BookingWithService } from "@/types";

// TODO: Replace with actual Supabase Auth — get the logged-in user
async function getCurrentUser() {
  // Placeholder: fetch the first user for now
  // Replace this with supabase.auth.getUser() once auth is set up
  const { data: user } = await supabase
    .from("users")
    .select("*")
    .limit(1)
    .single();
  return user;
}

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-gray-500">Please log in to view your dashboard.</p>
      </div>
    );
  }

  const { data: bookings } = await supabase
    .from("bookings")
    .select("*, services(*)")
    .eq("user_id", user.id)
    .order("date", { ascending: true })
    .order("start_time", { ascending: true });

  const allBookings = (bookings || []) as BookingWithService[];

  // Calculate stats
  const today = new Date();
  const startOfWeek = new Date(today);
  startOfWeek.setDate(today.getDate() - today.getDay());
  const startOfWeekStr = startOfWeek.toISOString().split("T")[0];
  const todayStr = today.toISOString().split("T")[0];

  const thisWeekBookings = allBookings.filter(
    (b) => b.date >= startOfWeekStr && b.date <= todayStr
  );

  const confirmedRevenue = thisWeekBookings
    .filter((b) => b.status === "confirmed")
    .reduce((sum, b) => sum + b.services.price, 0);

  const upcomingBookings = allBookings.filter(
    (b) => b.date >= todayStr && b.status !== "cancelled"
  );

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-gray-500">Welcome back, {user.name}</p>

        <StatsOverview
          totalThisWeek={thisWeekBookings.length}
          revenue={confirmedRevenue}
          nextAppointment={upcomingBookings[0] || null}
        />

        <BookingList bookings={allBookings} />
      </div>
    </main>
  );
}
```

**`/components/dashboard/StatsOverview.tsx`**

```tsx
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
```

**`/components/dashboard/BookingList.tsx`** — Client Component (handles actions)

```tsx
"use client";

import { useState } from "react";
import type { BookingWithService } from "@/types";
import BookingCard from "./BookingCard";

type Props = {
  bookings: BookingWithService[];
};

export default function BookingList({ bookings: initialBookings }: Props) {
  const [bookings, setBookings] = useState(initialBookings);
  const [filter, setFilter] = useState<"all" | "pending" | "confirmed" | "cancelled">("all");

  const filtered = filter === "all" ? bookings : bookings.filter((b) => b.status === filter);

  // Group by date
  const grouped = filtered.reduce<Record<string, BookingWithService[]>>((acc, booking) => {
    const dateKey = booking.date;
    if (!acc[dateKey]) acc[dateKey] = [];
    acc[dateKey].push(booking);
    return acc;
  }, {});

  async function handleUpdateStatus(id: string, status: string) {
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
    }
  }

  return (
    <div className="mt-6">
      {/* Filter tabs */}
      <div className="flex gap-2">
        {(["all", "pending", "confirmed", "cancelled"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition
              ${filter === f ? "bg-black text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Grouped bookings */}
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
```

**`/components/dashboard/BookingCard.tsx`**

```tsx
"use client";

import type { BookingWithService } from "@/types";

type Props = {
  booking: BookingWithService;
  onUpdateStatus: (id: string, status: string) => void;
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

      {/* Action buttons — only show for non-cancelled bookings */}
      {booking.status !== "cancelled" && (
        <div className="mt-3 flex gap-2">
          {booking.status === "pending" && (
            <button
              onClick={() => onUpdateStatus(booking.id, "confirmed")}
              className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white
                         transition hover:bg-green-700"
            >
              Confirm
            </button>
          )}
          <button
            onClick={() => onUpdateStatus(booking.id, "cancelled")}
            className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600
                       transition hover:bg-red-100"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
```

#### Deliverable

A functional dashboard that lets the provider manage all their bookings in one place.

---

### PHASE 7: Improvements and Polish

**Goal:** Harden the app and improve the user experience.

#### Error handling
- Show user-friendly error messages when API calls fail
- Handle network errors gracefully (retry or show a fallback)
- Validate all form inputs on both client and server
- Handle edge cases: booking a slot that was just taken, provider with no availability set, invalid username in URL

#### Loading states
- Show skeleton loaders or spinners while data is being fetched
- Disable buttons while a request is in progress to prevent double-clicks
- Show optimistic UI where appropriate (e.g., marking a booking as confirmed before the server responds)

#### UX polish
- Add transitions between booking steps
- Mobile-first responsive design review
- Accessibility: proper labels, focus management, keyboard navigation
- Toast notifications for actions (booking confirmed, cancelled, etc.)
- Empty states: "No bookings yet", "No services added", etc.

#### Code Implementation

**`/components/ui/Spinner.tsx`**

```tsx
type Props = {
  size?: "sm" | "md" | "lg";
};

const sizes = {
  sm: "h-4 w-4",
  md: "h-6 w-6",
  lg: "h-8 w-8",
};

export default function Spinner({ size = "md" }: Props) {
  return (
    <div
      className={`${sizes[size]} animate-spin rounded-full border-2 border-gray-300 border-t-black`}
      role="status"
      aria-label="Loading"
    />
  );
}
```

**`/components/ui/Button.tsx`**

```tsx
import Spinner from "./Spinner";

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  variant?: "primary" | "secondary" | "danger";
};

const variants = {
  primary: "bg-black text-white hover:bg-gray-800 disabled:opacity-50",
  secondary: "bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:opacity-50",
  danger: "bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50",
};

export default function Button({
  children,
  loading = false,
  variant = "primary",
  disabled,
  ...props
}: Props) {
  return (
    <button
      disabled={disabled || loading}
      className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm
                  font-medium transition ${variants[variant]}`}
      {...props}
    >
      {loading && <Spinner size="sm" />}
      {children}
    </button>
  );
}
```

**`/components/ui/Input.tsx`**

```tsx
import { forwardRef } from "react";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

const Input = forwardRef<HTMLInputElement, Props>(
  ({ label, error, ...props }, ref) => {
    return (
      <div>
        <label className="block text-sm font-medium text-gray-700">{label}</label>
        <input
          ref={ref}
          className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm focus:outline-none
            ${error ? "border-red-400 focus:border-red-500" : "border-gray-300 focus:border-black"}`}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";

export default Input;
```

#### Deliverable

A polished, production-ready experience that handles real-world conditions — slow networks, concurrent users, edge cases.

---

## 4. Development Rules

These rules apply throughout every phase. Follow them from day one.

1. **Use Server Components by default.** Every component is a Server Component unless it needs interactivity (clicks, state, effects). This is how the App Router works — don't opt out without a reason.

2. **Use `"use client"` only when needed.** If a component uses `useState`, `useEffect`, `onClick`, or any browser API, add `"use client"` at the top. Otherwise, leave it as a Server Component.

3. **Keep logic inside `/lib`.** Database queries, time slot calculations, validation functions, WhatsApp message formatting — all of this lives in `/lib`. Components should call functions from `/lib`, not contain business logic themselves.

4. **Use API routes for backend logic.** All data mutations (create, update, delete) go through `/app/api/` routes. Do not write directly to the database from client components.

5. **Do not build UI before backend is ready.** If the API route for bookings doesn't exist yet, do not build the booking form. The form has nothing to submit to. Build data → logic → UI, in that order, every time.

6. **Type everything.** Define TypeScript types for all models, API request/response shapes, and function parameters. Store shared types in `/types`.

7. **Keep components small.** If a component file exceeds ~100 lines, break it into smaller components. Each component should do one thing.

8. **Test at every phase.** After each phase, manually test everything before moving to the next. Verify API routes return correct data. Verify time slots calculate correctly. Verify bookings are saved. You can always check the Supabase table editor to see if data looks correct.

---

## 5. Suggested Folder Structure

```
/app
  /[username]
    page.tsx                  # Public booking page (Server Component)
  /dashboard
    page.tsx                  # Provider dashboard (Server Component)
  /api
    /bookings
      route.ts                # POST and GET bookings
      /[id]
        route.ts              # PATCH booking (confirm/cancel)
    /availability
      route.ts                # POST availability
      /[username]
        route.ts              # GET availability for a provider
    /services
      /[username]
        route.ts              # GET services for a provider
    /slots
      /[username]
        route.ts              # GET available time slots
  layout.tsx                  # Root layout
  page.tsx                    # Landing/home page

/components
  /booking
    BookingFlow.tsx             # Multi-step booking state machine
    ServiceCard.tsx            # Displays a single service
    DatePicker.tsx             # Date selection step
    TimeSlotPicker.tsx         # Time slot selection step
    ClientInfoForm.tsx         # Client info collection step
    BookingSummary.tsx         # Confirmation step
  /dashboard
    BookingList.tsx            # List of bookings with filters
    BookingCard.tsx            # Single booking with actions
    StatsOverview.tsx          # Quick stats panel
  /ui
    Button.tsx                 # Reusable button with loading state
    Input.tsx                  # Reusable input with error display
    Spinner.tsx                # Loading spinner

/lib
  supabase.ts                  # Supabase client setup (3 lines)
  slots.ts                     # Time slot generation and filtering
  validation.ts                # Input validation helpers
  whatsapp.ts                  # WhatsApp message formatting and sending

/types
  index.ts                     # All shared TypeScript types
```

---

## Summary of Phase Order

| Phase | Focus           | Depends on |
| ----- | --------------- | ---------- |
| 1     | Data Modeling   | Nothing    |
| 2     | Backend API     | Phase 1    |
| 3     | Time Slot Logic | Phase 2    |
| 4     | Public Page     | Phase 3    |
| 5     | WhatsApp Flow   | Phase 4    |
| 6     | Dashboard       | Phase 2    |
| 7     | Polish          | All above  |

Each phase produces something testable. Never move to the next phase until the current one works.
