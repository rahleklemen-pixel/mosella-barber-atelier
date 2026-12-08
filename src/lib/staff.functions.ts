import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// Admin-only: create a login for a barber, give it the barber role and link it to the barber profile.
export const createBarberAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ barberId: z.uuid(), email: z.email().max(255), password: z.string().min(8).max(72), fullName: z.string().trim().min(1).max(120) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) return { ok: false as const, error: "Samo administrator lahko ustvarja račune." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: barber } = await supabaseAdmin.from("barbers").select("id, profile_id").eq("id", data.barberId).maybeSingle();
    if (!barber) return { ok: false as const, error: "Brivec ne obstaja." };
    if (barber.profile_id) return { ok: false as const, error: "Ta brivec že ima račun." };
    const created = await supabaseAdmin.auth.admin.createUser({ email: data.email, password: data.password, email_confirm: true, user_metadata: { full_name: data.fullName } });
    if (created.error || !created.data.user) {
      return { ok: false as const, error: created.error?.message.includes("already") ? "Račun s to e-pošto že obstaja." : "Računa ni bilo mogoče ustvariti." };
    }
    const uid = created.data.user.id;
    const role = await supabaseAdmin.from("user_roles").insert({ user_id: uid, role: "barber" });
    const link = await supabaseAdmin.from("barbers").update({ profile_id: uid }).eq("id", data.barberId);
    if (role.error || link.error) {
      console.error(role.error ?? link.error);
      await supabaseAdmin.auth.admin.deleteUser(uid);
      return { ok: false as const, error: "Računa ni bilo mogoče povezati z brivcem." };
    }
    return { ok: true as const };
  });

// Admin-only: (de)activate a barber. Inactive barbers disappear from the website and cannot sign in.
export const setBarberActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ barberId: z.uuid(), active: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) return { ok: false as const, error: "Samo administrator lahko to spremeni." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: barber, error } = await supabaseAdmin.from("barbers").update({ is_active: data.active }).eq("id", data.barberId).select("profile_id").maybeSingle();
    if (error || !barber) return { ok: false as const, error: "Spremembe ni bilo mogoče shraniti." };
    if (barber.profile_id && barber.profile_id !== context.userId) {
      const ban = await supabaseAdmin.auth.admin.updateUserById(barber.profile_id, { ban_duration: data.active ? "none" : "876000h" });
      if (ban.error) console.error(ban.error);
    }
    return { ok: true as const };
  });
