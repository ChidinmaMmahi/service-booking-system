import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProvider } from "@/lib/auth";
import OnboardingFlow, {
  type OnboardingStep,
} from "@/components/onboarding/OnboardingFlow";
import type { Availability, Service } from "@/types";

export default async function OnboardingPage() {
  const user = await getCurrentProvider();
  const supabase = await createClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  let initialStep: OnboardingStep = "account";
  let initialServices: Service[] = [];
  let initialAvailability: Availability[] = [];
  let username = "";

  if (user) {
    username = user.username;

    const [{ data: services }, { data: availability }] = await Promise.all([
      supabase.from("services").select("*").eq("user_id", user.id).order("name"),
      supabase
        .from("availability")
        .select("*")
        .eq("user_id", user.id)
        .order("day_of_week"),
    ]);

    initialServices = (services || []) as Service[];
    initialAvailability = (availability || []) as Availability[];

    if (initialServices.length === 0) {
      initialStep = "services";
    } else if (initialAvailability.length === 0) {
      initialStep = "availability";
    } else {
      redirect("/dashboard");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-gray-900">
          {initialStep === "account"
            ? "Create your booking page"
            : "Finish setting up"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {initialStep === "account"
            ? "A few steps and clients can start booking with you"
            : "Add your services and availability so clients can book"}
        </p>

        <div className="mt-6">
          <OnboardingFlow
            initialStep={initialStep}
            username={username}
            bookingUrl={`${appUrl}/${username}`}
            initialServices={initialServices}
            initialAvailability={initialAvailability}
          />
        </div>
      </div>
    </main>
  );
}
