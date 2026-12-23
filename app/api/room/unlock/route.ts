import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { normaliseEmail, describeError } from "@/lib/newsletter-early-access";
import { saveTaggedSignup } from "@/lib/tagged-signup";

// "Keep posting", from the writing room after the free posts are used up.
// No payments yet: this records intent to pay, and we email a payment link later.
// Uses the existing waitlist tables (newsletter_early_access + answers) so no schema change
// is needed: the signup is saved like any other, and an answer row marks it as
// "Writing room unlimited". Shows up in admin.all_signups → waitlist_answers.
// Same response whether the email is new or not, so it never reveals who signed up.
const TAG = "Writing room unlimited";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`room-unlock:${ip}`).allowed) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }
  const email = normaliseEmail((body as { email?: unknown })?.email);
  if (!email) return NextResponse.json({ error: "invalid_email" }, { status: 400 });

  try {
    await saveTaggedSignup(email, TAG);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Room unlock: save error:", describeError(error));
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
}
