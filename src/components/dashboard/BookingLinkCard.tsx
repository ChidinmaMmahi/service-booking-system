"use client";

import Link from "next/link";
import { useState } from "react";
import Button from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";

type Props = {
  username: string;
  bookingUrl: string;
};

export default function BookingLinkCard({ username, bookingUrl }: Props) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(bookingUrl);
      setCopied(true);
      toast("Booking link copied!", "success");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Could not copy link", "error");
    }
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <p className="text-sm font-medium text-gray-700">Your booking link</p>
      <p className="mt-1 break-all text-sm text-gray-500">/{username}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={handleCopy}>
          {copied ? "Copied!" : "Copy link"}
        </Button>
        <Link
          href={`/${username}`}
          className="inline-flex items-center justify-center rounded-lg bg-black px-4 py-2.5 text-sm
                     font-medium text-white transition hover:bg-gray-800"
        >
          Visit page
        </Link>
      </div>
    </div>
  );
}
