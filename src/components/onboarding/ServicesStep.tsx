"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import type { Service } from "@/types";

type ServiceDraft = {
  name: string;
  description: string;
  duration: string;
  price: string;
};

type Props = {
  initialServices: Service[];
  onComplete: () => void;
  onBack?: () => void;
};

export default function ServicesStep({ initialServices, onComplete, onBack }: Props) {
  const [services, setServices] = useState<Service[]>(initialServices);
  const [draft, setDraft] = useState<ServiceDraft>({
    name: "",
    description: "",
    duration: "60",
    price: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ServiceDraft | "form", string>>>({});
  const [loading, setLoading] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setDraft((prev) => ({ ...prev, [name]: value }));
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleAddService(e: React.FormEvent) {
    e.preventDefault();
    const newErrors: typeof errors = {};

    if (!draft.name.trim()) newErrors.name = "Service name is required";
    const duration = Number(draft.duration);
    if (!draft.duration || Number.isNaN(duration) || duration <= 0) {
      newErrors.duration = "Enter duration in minutes";
    }
    const price = Number(draft.price);
    if (draft.price === "" || Number.isNaN(price) || price < 0) {
      newErrors.price = "Enter a valid price";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    setErrors({});

    try {
      const res = await fetch("/api/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name.trim(),
          description: draft.description.trim(),
          duration,
          price,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrors({ form: data.error || "Failed to add service" });
        setLoading(false);
        return;
      }

      setServices((prev) => [...prev, data]);
      setDraft({ name: "", description: "", duration: "60", price: "" });
    } catch {
      setErrors({ form: "Network error. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  function handleContinue() {
    if (services.length === 0) {
      setErrors({ form: "Add at least one service so clients can book" });
      return;
    }
    onComplete();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Services you offer</h2>
        <p className="mt-1 text-sm text-gray-500">
          Clients will choose from these when booking
        </p>
      </div>

      {errors.form && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600" role="alert">
          {errors.form}
        </div>
      )}

      {services.length > 0 && (
        <ul className="space-y-2">
          {services.map((service) => (
            <li
              key={service.id}
              className="flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3"
            >
              <div>
                <p className="font-medium text-gray-900">{service.name}</p>
                <p className="text-sm text-gray-500">
                  {service.duration} min · ₦{service.price.toLocaleString()}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form
        onSubmit={handleAddService}
        className="space-y-3 rounded-lg border border-dashed border-gray-300 p-4"
      >
        <p className="text-sm font-medium text-gray-700">
          {services.length === 0 ? "Add your first service" : "Add another service"}
        </p>

        <Input
          label="Service name"
          name="name"
          value={draft.name}
          onChange={handleChange}
          error={errors.name}
          placeholder="e.g. Classic Lash Set"
        />

        <div>
          <label className="block text-sm font-medium text-gray-700">
            Description (optional)
          </label>
          <textarea
            name="description"
            value={draft.description}
            onChange={handleChange}
            rows={2}
            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-black focus:outline-none"
            placeholder="Short summary for clients"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Duration (minutes)"
            name="duration"
            type="number"
            min={5}
            step={5}
            value={draft.duration}
            onChange={handleChange}
            error={errors.duration}
          />
          <Input
            label="Price"
            name="price"
            type="number"
            min={0}
            step={100}
            value={draft.price}
            onChange={handleChange}
            error={errors.price}
            placeholder="15000"
          />
        </div>

        <Button type="submit" variant="secondary" loading={loading}>
          Add service
        </Button>
      </form>

      <div className="flex gap-3">
        {onBack && (
          <Button type="button" variant="secondary" onClick={onBack}>
            Back
          </Button>
        )}
        <Button type="button" onClick={handleContinue} disabled={services.length === 0}>
          Continue
        </Button>
      </div>
    </div>
  );
}
