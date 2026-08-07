"use client";

import Link from "next/link";
import { useState } from "react";
import Button from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";

type Props = {
  username: string;
  bookingUrl: string;
};

export default function CompleteStep({ username, bookingUrl }: Props) {
  const [copied, setCopied] = useState(false);

  const fullUrl =
    username && bookingUrl.includes(`/${username}`)
      ? bookingUrl
      : username
        ? `${typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"}/${username}`
        : bookingUrl;

  async function handleCopy() {
    if (!username) {
      toast("Username missing — refresh the page and try again", "error");
      return;
    }

    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast("Booking link copied!", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Could not copy link", "error");
    }
  }

  return (
    <div className="space-y-6 text-center">
      <div>
        <h2 className="text-xl font-bold text-gray-900">You&apos;re all set</h2>
        <p className="mt-2 text-sm text-gray-500">
          Share your link so clients can book appointments with you
        </p>
      </div>

      <div className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-3">
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
          Your booking link
        </p>
        <p className="mt-1 break-all text-sm font-medium text-gray-900">
          {fullUrl || "—"}
        </p>
      </div>

      <div className="flex flex-col gap-3">
        <Button type="button" onClick={handleCopy} disabled={!username}>
          {copied ? "Copied!" : "Copy booking link"}
        </Button>
        <Link
          href={username ? `/${username}` : "/"}
          className="inline-flex items-center justify-center rounded-lg bg-gray-100 px-4 py-2.5 text-sm
                     font-medium text-gray-700 transition hover:bg-gray-200"
        >
          Visit booking page
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center rounded-lg bg-black px-4 py-2.5 text-sm
                     font-medium text-white transition hover:bg-gray-800"
        >
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
