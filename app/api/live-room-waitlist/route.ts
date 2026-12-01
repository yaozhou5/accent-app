import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  earlyAccessClient,
  earlyAccessEnvironment,
  isTestEmail,
  normaliseEmail,
  describeError,
} from "@/lib/newsletter-early-access";

// "Notify me when the live room opens", from the homepage.
// Uses the existing waitlist tables (newsletter_early_access + answers) so no schema change
// is needed: the signup is saved like any other, and an answer row marks it as
// "Live room waitlist". Shows up in admin.all_signups → waitlist_answers.
// Same response whether the email is new or not, so it never reveals who signed up.
const TAG = "Live room waitlist";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (!checkRateLimit(`live-room-waitlist:${ip}`).allowed) {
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
    const supabase = earlyAccessClient();
    const environment = earlyAccessEnvironment();
    const now = new Date().toISOString();

    let signupId: string;
    const existing = await supabase
      .from("newsletter_early_access")
      .select("id, submit_count")
      .eq("email", email)
      .eq("environment", environment)
      .maybeSingle();
    if (existing.error) throw existing.error;

    if (existing.data) {
      signupId = existing.data.id;
      const upd = await supabase
        .from("newsletter_early_access")
        .update({ last_submitted_at: now, submit_count: (existing.data.submit_count ?? 1) + 1 })
        .eq("id", signupId);
      if (upd.error) throw upd.error;
    } else {
      const ins = await supabase
        .from("newsletter_early_access")
        .insert({ email, environment, is_test: isTestEmail(email) })
        .select("id")
        .single();
      if (ins.error) {
        if (ins.error.code !== "23505") throw ins.error;
        const again = await supabase
          .from("newsletter_early_access")
          .select("id")
          .eq("email", email)
          .eq("environment", environment)
          .single();
        if (again.error) throw again.error;
        signupId = again.data.id;
      } else {
        signupId = ins.data.id;
      }
    }

    // Tag once per signup.
    const tagged = await supabase
      .from("newsletter_early_access_answers")
      .select("id")
      .eq("signup_id", signupId)
      .eq("answer", TAG)
      .limit(1);
    if (tagged.error) throw tagged.error;
    if (!tagged.data?.length) {
      const tag = await supabase
        .from("newsletter_early_access_answers")
        .insert({ signup_id: signupId, answer: TAG, answered_at: now });
      if (tag.error) throw tag.error;
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Live room waitlist: save error:", describeError(error));
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
}
