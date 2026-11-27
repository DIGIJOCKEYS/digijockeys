"use client";

import { LogOut } from "lucide-react";
import { useFormStatus } from "react-dom";
import { signOut } from "@/app/login/actions";
import styles from "./sign-out-button.module.css";

function SubmitButton({ email }: { email: string | null }) {
  const { pending } = useFormStatus();
  return (
    <button className={styles.button} disabled={pending} type="submit" title={email ?? undefined}>
      <LogOut aria-hidden="true" size={15} strokeWidth={1.9} />
      <span className={styles.label}>{pending ? "Signing out…" : email ?? "Sign out"}</span>
    </button>
  );
}

export function SignOutButton({ email }: { email: string | null }) {
  return (
    <form action={signOut}>
      <SubmitButton email={email} />
    </form>
  );
}
