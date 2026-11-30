import type { Metadata } from "next";
import Link from "next/link";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import styles from "./page.module.css";

// Placeholder while the policy is rewritten. The previous text is in git history.
export const metadata: Metadata = {
  title: "Privacy · Accent",
};

export default function PrivacyPage() {
  return (
    <div className={styles.page}>
      <nav className={styles.nav}>
        <Link className={styles.logo} href="/new">
          <i></i>accent
        </Link>
        <a className={styles.pill} href="/stage">
          Start writing
        </a>
      </nav>
      <main className={styles.body}>
        <p className={styles.kicker}>Being updated</p>
        <h1 className={styles.title}>Privacy</h1>
        <p className={styles.text}>
          We&rsquo;re rewriting this page. Questions in the meantime:{" "}
          <a href="mailto:hello@myaccent.io">hello@myaccent.io</a>
        </p>
          <div className={styles.cookie}>
            <CookieSettingsButton />
          </div>
      </main>
    </div>
  );
}
