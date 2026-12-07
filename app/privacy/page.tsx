import type { Metadata } from "next";
import Link from "next/link";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Privacy · Accent",
};

export default function PrivacyPage() {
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
        <p className={styles.kicker}>Privacy</p>
        <h1 className={styles.title}>Your writing stays yours.</h1>
        <p className={styles.updated}>Last updated 2 December 2026</p>

        <div className={styles.doc}>
          <p>
            Accent is a writing coach. Most of what you write stays in your own browser. Some of it has to reach our
            servers or a few service providers so a feature can work. This page says which is which, what happens to
            your data, and how to make us stop.
          </p>
          <p>
            For anything on this page, write to <a href="mailto:hello@myaccent.io">hello@myaccent.io</a>. A person
            reads it.
          </p>

          <h2>What stays on your device</h2>
          <p>
            Your daily lines, your weekly pieces, your challenge progress and your voice test results are saved in
            your browser, not on our servers. We can&rsquo;t read them, and we can&rsquo;t recover them if you clear
            your browser data or switch devices.
          </p>

          <h2>When you ask for feedback</h2>
          <p>
            When you ask the coach to read a line or a piece, or when you take the voice test, the text you wrote is
            sent to Anthropic, which runs the AI model, together with the settings you chose (such as your first
            language and coaching goals). Your name and email address are never sent.
          </p>
          <p>
            We don&rsquo;t keep that text. We keep a short usage record (which feature, how much, when; no text) for
            90 days to control costs, and error details for the same period, which can include part of a generated
            result. Anthropic processes the text under its commercial terms, which don&rsquo;t allow it to train
            models on your content. We don&rsquo;t use your writing to train models either.
          </p>

          <h2>The live writing room</h2>
          <p>
            In a live room, what you type is sent in real time to the other people in the same room, through
            Supabase&rsquo;s realtime service. That&rsquo;s the point of the room. We don&rsquo;t save it, and it
            disappears when the session ends, but the people in the room can read it and could copy it. Use a
            nickname if you prefer, and don&rsquo;t write anything you wouldn&rsquo;t share with them.
          </p>

          <h2>Live sessions and events</h2>
          <p>
            Our live sessions are listed on Luma and Eventbrite and held on Google Meet. When you register, the event
            platform collects your details under its own privacy policy and shares your name and email address with
            us so we can send you the link and reminders. Google handles the call itself. We keep event sign-ups for
            up to 12 months after the event, unless you also join our email list.
          </p>

          <h2>What we keep, and why</h2>
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Why</th>
                  <th>Legal basis</th>
                  <th>Kept</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Email address you leave on a form (early access, live room waitlist, voice test, newsletter)</td>
                  <td>To tell you when something you asked about is ready. Optional answers help us decide what to build</td>
                  <td>Consent (Art. 6(1)(a) GDPR)</td>
                  <td>Until you ask us to remove it</td>
                </tr>
                <tr>
                  <td>Event registrations (name, email)</td>
                  <td>To run the session and send you the link</td>
                  <td>Contract (Art. 6(1)(b))</td>
                  <td>Up to 12 months after the event</td>
                </tr>
                <tr>
                  <td>Account details, if you have an account: email address and sign-in session</td>
                  <td>To sign you in</td>
                  <td>Contract (Art. 6(1)(b))</td>
                  <td>Until you delete your account</td>
                </tr>
                <tr>
                  <td>What you save to an account: drafts, notes, uploaded images, voice profile, saved practice stats and AI results</td>
                  <td>To provide the tool</td>
                  <td>Contract (Art. 6(1)(b))</td>
                  <td>Until you delete it or your account</td>
                </tr>
                <tr>
                  <td>AI usage records (no text) and error details</td>
                  <td>To control costs and fix failures</td>
                  <td>Legitimate interest (Art. 6(1)(f))</td>
                  <td>90 days</td>
                </tr>
                <tr>
                  <td>How you found us (referring page, campaign tags), on account sign-up</td>
                  <td>To know which channels bring people</td>
                  <td>Legitimate interest (Art. 6(1)(f))</td>
                  <td>Until you delete your account</td>
                </tr>
                <tr>
                  <td>Server logs</td>
                  <td>Keeping the site up and secure</td>
                  <td>Legitimate interest (Art. 6(1)(f))</td>
                  <td>1 hour</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2>Analytics and cookies</h2>
          <p>
            The homepage, the writing room and the voice test set no cookies and store nothing on your device. They
            count visits and a few anonymous steps, such as finishing the voice test or using the coach, with PostHog
            and Vercel Web Analytics. Nothing you write is included, and you get a fresh anonymous ID on every page
            load, so visits aren&apos;t linked to you or to each other.
          </p>
          <p>
            The account pages measure visits without cookies by default. If you choose <strong>Accept</strong> in the
            cookie banner, we also set an analytics identifier, record sessions with all text and form fields masked,
            and link your activity to your account. <strong>Reject</strong> is as easy as Accept, and the site works
            the same either way. You can change your choice at any time with the Cookie settings button at the
            bottom of this page.
          </p>
          <p>
            The only other cookies are the ones that keep you signed in. Those are strictly necessary.
          </p>

          <h2>Who else sees it</h2>
          <p>These providers process data on our behalf under data processing agreements:</p>
          <div className={styles.tableWrap}>
            <table>
              <thead>
                <tr>
                  <th>Provider</th>
                  <th>What for</th>
                  <th>Where</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Vercel</td><td>Hosting the site, running the server and counting visits</td><td>EU (Ireland)</td></tr>
                <tr><td>Supabase</td><td>Database, sign-in, the live room&rsquo;s realtime connection</td><td>EU (Ireland)</td></tr>
                <tr><td>Anthropic</td><td>AI feedback</td><td>US</td></tr>
                <tr><td>Resend</td><td>Sending email</td><td>EU (Ireland); US company</td></tr>
                <tr><td>PostHog</td><td>Anonymous visit counts across the site, and on account pages session recording with your consent</td><td>EU</td></tr>
              </tbody>
            </table>
          </div>
          <p>
            Luma, Eventbrite and Google (Meet) are independent services that you use directly for live sessions,
            under their own privacy policies. We don&rsquo;t sell personal data.
          </p>
          <p>
            Some providers are US companies, and some data may be processed in the US. Vercel is certified under the
            EU&ndash;US Data Privacy Framework and also uses the European Commission&rsquo;s Standard Contractual
            Clauses. Resend is certified under the Data Privacy Framework. Anthropic uses Standard Contractual
            Clauses.
          </p>

          <h2>Your rights</h2>
          <p>Under the GDPR you can ask us to:</p>
          <ul>
            <li>give you a copy of your data,</li>
            <li>correct it,</li>
            <li>delete it,</li>
            <li>restrict what we do with it,</li>
            <li>hand it over in a portable format, or</li>
            <li>stop processing based on legitimate interest.</li>
          </ul>
          <p>
            Where we rely on consent, you can withdraw it at any time, for example by replying to any email we send
            or writing to us. That doesn&rsquo;t affect what happened before.
          </p>
          <p>
            To delete your data or your account, email <a href="mailto:hello@myaccent.io">hello@myaccent.io</a>. We
            reply within one month, at no charge. Usage and error records are unlinked from you straight away and
            deleted within 90 days.
          </p>
          <p>
            If you think we&rsquo;ve handled your data badly, you can complain to the Dutch data protection
            authority, the <a href="https://autoriteitpersoonsgegevens.nl">Autoriteit Persoonsgegevens</a>, or to
            the authority in the EU country where you live.
          </p>

          <h2>Age</h2>
          <p>
            Accent is for people aged 16 and over. We don&rsquo;t knowingly collect data from anyone younger.
          </p>

          <h2>Security</h2>
          <p>
            Data is encrypted in transit, and access to what we store is limited to the person who runs Accent. No
            system is perfectly secure, which is one reason your writing stays on your device unless a feature needs
            it.
          </p>

          <h2>Changes</h2>
          <p>
            If this page changes in a way that matters, we&rsquo;ll update the date at the top and tell people on
            our email list.
          </p>
        </div>
      </main>
      <footer className={styles.footer}>
        <div className={styles.footerLinks}>
          <Link href="/">Home</Link>
          <Link href="/terms">Terms</Link>
          <a href="mailto:hello@myaccent.io">hello@myaccent.io</a>
          <div className={styles.cookie}>
            <CookieSettingsButton />
          </div>
        </div>
        <p>
          Accent is operated by Accent AI, registered with the Netherlands Chamber of Commerce (KvK) under number
          98500562, which is the controller of your personal data.
        </p>
      </footer>
    </div>
  );
}
