"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SignInState = { error: string };

const SAFE_NEXT_PREFIX = "/";

/** Only same-origin, absolute-path redirects are honoured — never "//evil.com". */
function resolveNext(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") return "/overview";
  if (!value.startsWith(SAFE_NEXT_PREFIX) || value.startsWith("//")) return "/overview";
  if (value.includes("\\") || value.includes("://")) return "/overview";
  return value;
}

export async function signInWithPassword(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = formData.get("email");
  const password = formData.get("password");

  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return { error: "Email and password are required." };
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return { error: "Sign-in is unavailable: the auth provider is misconfigured." };
  }
  if (!supabase) return { error: "Sign-in is unavailable: the auth provider is not configured." };

  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });

  if (error) {
    // Deliberately vague: never reveal whether an address has an account.
    if (error.status === 400 || error.code === "invalid_credentials") {
      return { error: "Incorrect email or password." };
    }
    if (error.code === "email_not_confirmed") {
      return { error: "This account has not been confirmed yet." };
    }
    return { error: "Sign-in failed. Try again." };
  }

  revalidatePath("/", "layout");
  redirect(resolveNext(formData.get("next")));
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
