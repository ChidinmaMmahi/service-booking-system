import type { Booking, Service } from "@/types";

function formatDate(dateStr: string): string {
  return new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const ampm = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, "0")} ${ampm}`;
}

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

export function generateWhatsAppLink(phone: string, message: string): string {
  const cleanPhone = phone.replace(/\D/g, "");
  const encodedMessage = encodeURIComponent(message);
  return `https://wa.me/${cleanPhone}?text=${encodedMessage}`;
}

export async function sendWhatsAppMessage(
  to: string,
  message: string
): Promise<{ success: boolean; error?: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_WHATSAPP_FROM;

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
