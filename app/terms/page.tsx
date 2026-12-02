import type { Metadata } from "next";
import Link from "next/link";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Terms · Accent",
};

export default function TermsPage() {
  return (
    <div className={styles.page}>
      <nav className={styles.nav}>
        <Link className={styles.logo} href="/">
          <i></i>accent
        </Link>
        <a className={styles.pill} href="/stage">
          Start writing
        </a>
      </nav>
      <main className={styles.body}>
        <p className={styles.kicker}>Terms</p>
        <h1 className={styles.title}>The plain version.</h1>
        <p className={styles.updated}>Last updated 2 December 2026</p>

        <div className={styles.doc}>
          <h2>Who you&rsquo;re dealing with</h2>
          <p>
            Accent is run by Accent AI, registered with the Netherlands Chamber of Commerce (KvK) under number
            98500562. You can reach us at <a href="mailto:hello@myaccent.io">hello@myaccent.io</a>.
          </p>

          <h2>What Accent is</h2>
          <p>
            A writing coach. It gives you daily writing prompts, AI feedback on what you write, a free voice test and
            live writing sessions with other people.
          </p>
          <p>
            It is early software. Features are incomplete, things break, and the product may change substantially or
            stop. Where the site says something is coming soon, it isn&rsquo;t available yet.
          </p>

          <h2>What the coach is, and isn&rsquo;t</h2>
          <p>
            The coach is an AI. It points at your writing and explains what it notices; it doesn&rsquo;t write for
            you. Its feedback can be wrong, and its scores describe a draft, not you. It isn&rsquo;t professional,
            academic, legal or immigration advice, and it can&rsquo;t certify your English level. What you write and
            publish is your choice and your responsibility.
          </p>

          <h2>Your writing</h2>
          <p>
            What you write is yours. We claim no ownership of it and no licence to use it beyond what&rsquo;s needed
            to do what you asked, such as sending it to the AI for feedback or showing it to the people in your live
            room. We don&rsquo;t use your writing to train AI models. See <Link href="/privacy">Privacy</Link> for
            where it&rsquo;s stored.
          </p>

          <h2>Live rooms and sessions</h2>
          <p>
            In live rooms and sessions, other people see what you write and say. Be kind: everyone there is writing
            in progress, often in a second language. Don&rsquo;t share other people&rsquo;s private information, and
            don&rsquo;t record or publish anyone else&rsquo;s writing without their permission. We may remove
            anyone from a room or session who makes it unpleasant for others.
          </p>

          <h2>Using it decently</h2>
          <p>Please don&rsquo;t:</p>
          <ul>
            <li>harass, threaten or demean anyone,</li>
            <li>post anything unlawful, hateful, sexual or infringing,</li>
            <li>try to break, overload, scrape or get around the limits of the service, or</li>
            <li>use Accent to produce writing for others to pass off as their own work where that isn&rsquo;t allowed.</li>
          </ul>
          <p>We can suspend access if any of this happens.</p>

          <h2>Cost</h2>
          <p>
            Accent is free while it is in early access, and so are our live sessions unless an event page says
            otherwise. Prices shown on the site are for plans that aren&rsquo;t on sale yet. You will never be
            charged unless you choose a paid plan yourself. Before you pay, we&rsquo;ll show you the price, what&rsquo;s
            included, how to cancel, and your legal right to withdraw as an EU consumer.
          </p>

          <h2>Availability and liability</h2>
          <p>
            The service is provided as is. We don&rsquo;t promise it will always be available, accurate or free of
            faults.
          </p>
          <p>
            To the extent the law allows, we aren&rsquo;t liable for indirect or consequential loss. Our total
            liability to you is limited to what you paid us in the 12 months before the claim, or &euro;100 if you
            paid nothing. None of this limits liability for intent or gross negligence, death or personal injury,
            fraud, or anything else that can&rsquo;t be limited under Dutch law. If you&rsquo;re a consumer, your
            statutory rights under Dutch and EU law are not affected.
          </p>

          <h2>Ending it</h2>
          <p>
            Stop using Accent whenever you like. Ask us to delete your data and we will; see{" "}
            <Link href="/privacy">Privacy</Link>.
          </p>

          <h2>Changes</h2>
          <p>
            These terms may change. If a change matters, we&rsquo;ll update the date at the top and tell people on
            our email list before it applies.
          </p>

          <h2>Law and disputes</h2>
          <p>
            Dutch law applies, and disputes go to the competent court of Midden-Nederland. If you&rsquo;re a consumer
            in the EU, you keep the protection of your own country&rsquo;s mandatory consumer law and can bring a
            claim there. Before any of that, please write to us: most things can be sorted out by email.
          </p>
        </div>
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerLinks}>
          <Link href="/">Home</Link>
          <Link href="/privacy">Privacy</Link>
          <a href="mailto:hello@myaccent.io">hello@myaccent.io</a>
          <div className={styles.cookie}>
            <CookieSettingsButton />
          </div>
        </div>
        <p>
          Accent is the trading name of Accent AI, registered with the Dutch Chamber of Commerce (KvK) under number
          98500562. The registered address is held in the KvK register.
        </p>
      </footer>
    </div>
  );
}
