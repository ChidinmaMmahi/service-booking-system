"use client";

import { useState } from "react";
import Link from "next/link";
import AccountStep from "./AccountStep";
import ServicesStep from "./ServicesStep";
import AvailabilityStep from "./AvailabilityStep";
import CompleteStep from "./CompleteStep";
import type { Availability, Service } from "@/types";

export type OnboardingStep = "account" | "services" | "availability" | "complete";

const STEP_ORDER: OnboardingStep[] = ["account", "services", "availability", "complete"];

type Props = {
  initialStep: OnboardingStep;
  username: string;
  bookingUrl: string;
  initialServices: Service[];
  initialAvailability: Availability[];
};

function buildBookingUrl(username: string, fallbackUrl: string) {
  if (!username) return fallbackUrl;
  if (typeof window !== "undefined") {
    return `${window.location.origin}/${username}`;
  }
  return fallbackUrl.includes(username) ? fallbackUrl : `${fallbackUrl.replace(/\/$/, "")}/${username}`;
}

export default function OnboardingFlow({
  initialStep,
  username: initialUsername,
  bookingUrl: initialBookingUrl,
  initialServices,
  initialAvailability,
}: Props) {
  const [step, setStep] = useState<OnboardingStep>(initialStep);
  const [username, setUsername] = useState(initialUsername);
  const currentIndex = STEP_ORDER.indexOf(step);
  const bookingUrl = buildBookingUrl(username, initialBookingUrl);

  return (
    <div>
      {step !== "complete" && (
        <div className="mb-6 flex gap-1" role="progressbar" aria-label="Setup progress">
          {STEP_ORDER.slice(0, -1).map((s, i) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded transition-colors ${
                i <= currentIndex ? "bg-black" : "bg-gray-200"
              }`}
            />
          ))}
        </div>
      )}

      {step === "account" && (
        <>
          <AccountStep
            onComplete={(newUsername) => {
              setUsername(newUsername);
              setStep("services");
            }}
          />
          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{" "}
            <Link
              href="/login?next=/onboarding"
              className="font-medium text-gray-900 hover:underline"
            >
              Log in
            </Link>
          </p>
        </>
      )}

      {step === "services" && (
        <ServicesStep
          initialServices={initialServices}
          onComplete={() => setStep("availability")}
          onBack={initialStep === "account" ? () => setStep("account") : undefined}
        />
      )}

      {step === "availability" && (
        <AvailabilityStep
          initialAvailability={initialAvailability}
          onComplete={() => setStep("complete")}
          onBack={() => setStep("services")}
        />
      )}

      {step === "complete" && (
        <CompleteStep username={username} bookingUrl={bookingUrl} />
      )}
    </div>
  );
}
