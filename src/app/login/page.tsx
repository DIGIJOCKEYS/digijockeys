import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "./login-form";
import { getSupabaseAuthenticatedUser } from "@/lib/supabase/auth";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import styles from "./login.module.css";

export const metadata: Metadata = { title: "Sign in" };
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  let configured = false;
  try {
    configured = getSupabasePublicConfig() !== null;
  } catch {
    configured = false;
  }

  const user = await getSupabaseAuthenticatedUser();
  if (user) redirect("/overview");

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.brand}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.lockup} src="/brand/lockup.png" alt="DigiJockeys" />
          <span className={styles.brandName}>AI Operations Center</span>
        </div>
        <h1 className={styles.title}>Sign in</h1>
        <p className={styles.subtitle}>
          Operational data is private. Use your Supabase account to open the dashboard.
        </p>

        {configured ? (
          <LoginForm />
        ) : (
          <p className={styles.notice} role="alert">
            Authentication is not configured. Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to enable sign-in.
          </p>
        )}

        <p className={styles.footnote}>
          Sessions are verified server-side against the project&apos;s published signing keys.
        </p>
      </div>
    </main>
  );
}
