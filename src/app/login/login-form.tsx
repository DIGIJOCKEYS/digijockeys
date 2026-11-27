"use client";

import { useActionState } from "react";
import { signInWithPassword } from "./actions";
import styles from "./login-form.module.css";

const initialState = { error: "" as string };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signInWithPassword, initialState);

  return (
    <form action={formAction} className={styles.form}>
      <label className={styles.field}>
        <span className={styles.label}>Email</span>
        <input
          autoComplete="email"
          className={styles.input}
          name="email"
          required
          type="email"
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Password</span>
        <input
          autoComplete="current-password"
          className={styles.input}
          minLength={8}
          name="password"
          required
          type="password"
        />
      </label>
      {state.error ? <p className={styles.error} role="alert">{state.error}</p> : null}
      <button className={styles.submit} disabled={pending} type="submit">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
