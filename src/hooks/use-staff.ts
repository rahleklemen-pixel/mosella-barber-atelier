import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type StaffState = {
  loading: boolean;
  session: Session | null;
  roles: ("admin" | "barber")[];
  barberId: string | null;
};

// Browser-only session + role lookup. Roles come from user_roles (RLS: own rows), never from the client.
export function useStaff(): StaffState {
  const [state, setState] = useState<StaffState>({ loading: true, session: null, roles: [], barberId: null });

  useEffect(() => {
    let active = true;
    const load = async (session: Session | null) => {
      if (!session) { if (active) setState({ loading: false, session: null, roles: [], barberId: null }); return; }
      const [r, b] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", session.user.id),
        supabase.from("barbers").select("id").eq("profile_id", session.user.id).maybeSingle(),
      ]);
      if (active) setState({ loading: false, session, roles: (r.data ?? []).map((x) => x.role), barberId: b.data?.id ?? null });
    };
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => { setTimeout(() => load(session), 0); });
    supabase.auth.getSession().then(({ data }) => load(data.session));
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  return state;
}
