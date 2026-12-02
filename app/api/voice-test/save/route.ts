import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { normaliseEmail, describeError } from "@/lib/newsletter-early-access";
import { saveTaggedSignup } from "@/lib/tagged-signup";

// "Save my voice profile" at the end of /voice-test. Saves the email to the waitlist
// tables, tagged "Voice test", so it shows up in admin.all_signups.
const TAG = "Voice test";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`voice-test-save:${ip}`).allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }
  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = normaliseEmail(body?.email);
  if (!email) return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  try {
    await saveTaggedSignup(email, TAG);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Voice test save error:", describeError(error));
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
}
