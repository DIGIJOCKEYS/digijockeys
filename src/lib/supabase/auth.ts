import "server-only";

import type { User } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "./server";

export async function getSupabaseAuthenticatedUser(): Promise<User | null> {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;

    const { data, error } = await supabase.auth.getUser();
    if (error) return null;
    return data.user;
  } catch {
    return null;
  }
}
