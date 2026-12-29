import { NextResponse } from "next/server";
import { getCustomer } from "@/lib/customer-auth";

export const runtime = "nodejs";

export async function GET() {
  const customer = await getCustomer();
  if (!customer) {
    return NextResponse.json({ authenticated: false, linked: false }, {
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }

  // Do not silently create or link an AI account from a phone number.
  // The customer must complete the AI OTP verification flow first.
  return NextResponse.json({
    authenticated: true,
    linked: false,
    reason: "otp_verification_required",
    name: typeof customer.name === "string" ? customer.name : "",
  }, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}
