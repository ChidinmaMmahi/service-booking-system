"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import {
  normalizeUsername,
  validateSignupForm,
  type SignupFormData,
} from "@/lib/auth-validation";

type Props = {
  onComplete: (username: string) => void;
};

export default function AccountStep({ onComplete }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<SignupFormData>({
    name: "",
    username: "",
    email: "",
    phone: "",
    password: "",
  });
  const [errors, setErrors] = useState<Partial<Record<keyof SignupFormData | "form", string>>>({});
  const [loading, setLoading] = useState(false);

  const normalizedUsername = normalizeUsername(form.username);
  const bookingPath = normalizedUsername ? `/${normalizedUsername}` : "/your-username";

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    const nextValue = name === "username" ? normalizeUsername(value) : value;
    setForm((prev) => ({ ...prev, [name]: nextValue }));
    if (errors[name as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function checkUsernameAvailable(username: string): Promise<boolean> {
    const res = await fetch(`/api/auth/check-username?username=${encodeURIComponent(username)}`);
    if (!res.ok) return false;
    const data = await res.json();
    return data.available;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const validationErrors = validateSignupForm({ ...form, username: normalizedUsername });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    setErrors({});

    const available = await checkUsernameAvailable(normalizedUsername);
    if (!available) {
      setErrors({ username: "This username is already taken" });
      setLoading(false);
      return;
    }

    const supabase = createClient();

    const { data: authData, error: signUpError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding`,
        data: {
          name: form.name.trim(),
          username: normalizedUsername,
          phone: form.phone.trim(),
          timezone: "Africa/Lagos",
        },
      },
    });

    if (signUpError) {
      setErrors({ form: signUpError.message });
      setLoading(false);
      return;
    }

    if (!authData.user) {
      setErrors({ form: "Could not create account. Please try again." });
      setLoading(false);
      return;
    }

    if (!authData.session) {
      setErrors({
        form: "Check your email to confirm your account, then log in to finish setup.",
      });
      setLoading(false);
      router.push("/login?next=/onboarding");
      return;
    }

    const { error: profileError } = await supabase.from("users").upsert(
      {
        id: authData.user.id,
        name: form.name.trim(),
        username: normalizedUsername,
        email: form.email.trim(),
        phone: form.phone.trim(),
        timezone: "Africa/Lagos",
      },
      { onConflict: "id" },
    );

    if (profileError) {
      setErrors({ form: profileError.message });
      setLoading(false);
      return;
    }

    onComplete(normalizedUsername);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-gray-900">Your business</h2>
        <p className="mt-1 text-sm text-gray-500">
          Create an account and claim your booking link
        </p>
      </div>

      {errors.form && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600" role="alert">
          {errors.form}
        </div>
      )}

      <Input
        label="Business name"
        name="name"
        value={form.name}
        onChange={handleChange}
        error={errors.name}
        placeholder="e.g. Chidinma's Lashes"
      />

      <div>
        <Input
          label="Booking link username"
          name="username"
          value={form.username}
          onChange={handleChange}
          error={errors.username}
          placeholder="chidinma"
        />
        <p className="mt-1 text-xs text-gray-500">
          Your page: <span className="font-medium text-gray-700">{bookingPath}</span>
        </p>
      </div>

      <Input
        label="Email"
        type="email"
        name="email"
        autoComplete="email"
        value={form.email}
        onChange={handleChange}
        error={errors.email}
      />

      <Input
        label="WhatsApp phone"
        type="tel"
        name="phone"
        autoComplete="tel"
        value={form.phone}
        onChange={handleChange}
        error={errors.phone}
        placeholder="+2348012345678"
      />

      <Input
        label="Password"
        type="password"
        name="password"
        autoComplete="new-password"
        value={form.password}
        onChange={handleChange}
        error={errors.password}
      />

      <div className="w-full">
        <Button type="submit" loading={loading} className="w-full">
          Continue
        </Button>
      </div>
    </form>
  );
}
