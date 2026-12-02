import {
  earlyAccessClient,
  earlyAccessEnvironment,
  isTestEmail,
} from "@/lib/newsletter-early-access";

// Saves an email to the waitlist tables (newsletter_early_access + answers) and tags it
// once with `tag` (e.g. "Live room waitlist", "Voice test"). Shows up in
// admin.all_signups → waitlist_answers. Throws on a database error.
export async function saveTaggedSignup(email: string, tag: string): Promise<void> {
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
    .eq("answer", tag)
    .limit(1);
  if (tagged.error) throw tagged.error;
  if (!tagged.data?.length) {
    const added = await supabase
      .from("newsletter_early_access_answers")
      .insert({ signup_id: signupId, answer: tag, answered_at: now });
    if (added.error) throw added.error;
  }

}
