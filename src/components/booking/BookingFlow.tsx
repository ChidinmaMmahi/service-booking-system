"use client";

import { useState } from "react";
import type { Service, Availability } from "@/types";
import ServiceCard from "./ServiceCard";
import DatePicker from "./DatePicker";
import TimeSlotPicker from "./TimeSlotPicker";
import ClientInfoForm from "./ClientInfoForm";
import BookingSummary from "./BookingSummary";

type Step = "service" | "date" | "time" | "info" | "confirm" | "success";

const STEP_ORDER: Step[] = ["service", "date", "time", "info", "confirm"];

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
  const [error, setError] = useState("");
  const [whatsappLink, setWhatsappLink] = useState("");

  const availableDays = availability.map((a) => a.day_of_week);
  const currentStepIndex = STEP_ORDER.indexOf(step);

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
    if (currentStepIndex > 0) {
      setError("");
      setStep(STEP_ORDER[currentStepIndex - 1]);
    }
  }

  async function handleConfirm() {
    if (!selectedService) return;
    setError("");

    try {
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
        const data = await res.json();
        setWhatsappLink(data.whatsappLink || "");
        setStep("success");
      } else {
        const data = await res.json();
        setError(data.error || "Something went wrong. Please try again.");
      }
    } catch {
      setError("Network error. Please check your connection and try again.");
    }
  }

  if (services.length === 0) {
    return (
      <div className="mt-6 rounded-lg bg-gray-50 p-6 text-center">
        <p className="text-gray-500">No services available at the moment.</p>
        <p className="mt-1 text-sm text-gray-400">Please check back later.</p>
      </div>
    );
  }

  return (
    <div className="mt-6" key={step}>
      {step !== "success" && (
        <div className="mb-6 flex gap-1" role="progressbar" aria-label="Booking progress">
          {STEP_ORDER.map((s, i) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded transition-colors ${
                i < currentStepIndex
                  ? "bg-black"
                  : i === currentStepIndex
                    ? "bg-black"
                    : "bg-gray-200"
              }`}
            />
          ))}
        </div>
      )}

      {step !== "service" && step !== "success" && (
        <button
          onClick={handleBack}
          className="mb-4 text-sm text-gray-500 hover:text-gray-700"
          aria-label="Go back to previous step"
        >
          &larr; Back
        </button>
      )}

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600" role="alert">
          {error}
        </div>
      )}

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

      {step === "date" && (
        <DatePicker availableDays={availableDays} onSelect={handleSelectDate} />
      )}

      {step === "time" && selectedService && (
        <TimeSlotPicker
          username={username}
          serviceId={selectedService.id}
          date={selectedDate}
          onSelect={handleSelectTime}
        />
      )}

      {step === "info" && <ClientInfoForm onSubmit={handleSubmitInfo} />}

      {step === "confirm" && selectedService && (
        <BookingSummary
          service={selectedService}
          date={selectedDate}
          time={selectedTime}
          clientInfo={clientInfo}
          onConfirm={handleConfirm}
        />
      )}

      {step === "success" && (
        <div className="rounded-lg bg-green-50 p-6 text-center">
          <h2 className="text-xl font-bold text-green-800">Booking submitted!</h2>
          <p className="mt-2 text-green-700">
            Your booking is pending confirmation.
          </p>
          {whatsappLink && (
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block rounded-lg bg-green-600 px-6 py-3 text-sm font-medium
                         text-white transition hover:bg-green-700"
            >
              Notify provider via WhatsApp
            </a>
          )}
        </div>
      )}
    </div>
  );
}
