import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Publishable-key client for public reads (RLS applies as anon).
export function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

export const BOOKING_ERRORS: Record<string, string> = {
  SLOT_TAKEN: "Ta termin je bil pravkar zaseden. Izberite drug termin.",
  RATE_LIMITED: "Preveč rezervacij v kratkem času. Poskusite znova kasneje ali nas pokličite.",
  DUPLICATE: "Za ta čas že imate rezervacijo.",
  SERVICE_UNAVAILABLE: "Izbrana storitev ni več na voljo.",
};
