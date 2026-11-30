import type { Metadata } from "next";
import Link from "next/link";
import { CookieSettingsButton } from "@/components/CookieSettingsButton";
import styles from "./page.module.css";

// Placeholder while the policy is rewritten. The previous text is in git history.
export const metadata: Metadata = {
  title: "Privacy — Accent",
};

export default function PrivacyPage() {
  return (
    <div className="accent-legacy">
      <div className={styles.wrap}>
        <nav>
          <div className={styles.in}>
            <Link className={styles.word} href="/">
              Acc<em>e</em>nt
            </Link>
            <span className={styles.sp}></span>
            <Link className={styles.back} href="/">
              Back
            </Link>
          </div>
        </nav>

        <h1>Privacy</h1>
        <p className={styles.sub}>Being updated</p>

        <p>
          We&rsquo;re rewriting this page. Questions in the meantime:{" "}
          <a href="mailto:hello@myaccent.io">hello@myaccent.io</a>.
        </p>
        <p>
          <CookieSettingsButton />
        </p>
      </div>
    </div>
  );
}
