"use client";

import { useState } from "react";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";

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
  const [errors, setErrors] = useState<Partial<Record<keyof ClientInfo, string>>>({});

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (errors[name as keyof ClientInfo]) {
      setErrors({ ...errors, [name]: undefined });
    }
  }

  function validate(): boolean {
    const newErrors: typeof errors = {};
    if (!form.clientName.trim()) newErrors.clientName = "Name is required";
    if (!form.clientPhone.trim()) newErrors.clientPhone = "Phone number is required";
    if (form.clientEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.clientEmail)) {
      newErrors.clientEmail = "Enter a valid email address";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-lg font-semibold">Your details</h2>

      <Input
        label="Name *"
        name="clientName"
        value={form.clientName}
        onChange={handleChange}
        error={errors.clientName}
        autoComplete="name"
      />

      <Input
        label="Phone number *"
        name="clientPhone"
        value={form.clientPhone}
        onChange={handleChange}
        type="tel"
        placeholder="+234..."
        error={errors.clientPhone}
        autoComplete="tel"
      />

      <Input
        label="Email (optional)"
        name="clientEmail"
        value={form.clientEmail}
        onChange={handleChange}
        type="email"
        error={errors.clientEmail}
        autoComplete="email"
      />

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

      <Button type="submit" className="w-full">
        Continue
      </Button>
    </form>
  );
}
