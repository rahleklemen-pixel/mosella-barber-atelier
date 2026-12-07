import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, addDays, startOfDay } from "date-fns";
import { sl } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Panel, smallBtn, STATUS_CLS, STATUS_LABEL } from "./ui";

type Status = Database["public"]["Enums"]["booking_status"];
const hm = (d: string) => format(new Date(d), "HH:mm");

export function CalendarTab({ barbers, isAdmin, ownBarberId }: { barbers: { id: string; display_name: string }[]; isAdmin: boolean; ownBarberId: string | null }) {
  const qc = useQueryClient();
  const [day, setDay] = useState(() => startOfDay(new Date()));
  const [barber, setBarber] = useState<string>(isAdmin ? "all" : ownBarberId ?? "");
  const [view, setView] = useState<"day" | "upcoming" | "past">("day");
  const from = day.toISOString();
  const to = addDays(day, 1).toISOString();
  const weekday = ((day.getDay() + 6) % 7) + 1;

  const bookings = useQuery({
    queryKey: ["dash-bookings", view, from, barber],
    queryFn: async () => {
      let q = supabase.from("bookings").select("id, barber_id, customer_name, customer_email, customer_phone, start_at, end_at, status, services(name, price)");
      if (view === "day") q = q.gte("start_at", from).lt("start_at", to).order("start_at");
      else if (view === "upcoming") q = q.gte("start_at", new Date().toISOString()).order("start_at").limit(100);
      else q = q.lt("start_at", new Date().toISOString()).order("start_at", { ascending: false }).limit(100);
      if (barber !== "all" && barber) q = q.eq("barber_id", barber);
      const { data, error } = await q;
      if (error) throw error;
      return data;
    },
  });

  const schedule = useQuery({
    queryKey: ["dash-day-schedule", from, barber],
    enabled: view === "day",
    queryFn: async () => {
      let wh = supabase.from("working_hours").select("barber_id, start_time, end_time, is_working").eq("weekday", weekday);
      let bl = supabase.from("availability_blocks").select("id, barber_id, start_at, end_at, reason").lt("start_at", to).gt("end_at", from);
      let ov = supabase.from("schedule_overrides").select("id, barber_id, start_time, end_time, note").eq("day", format(day, "yyyy-MM-dd"));
      if (barber !== "all" && barber) { wh = wh.eq("barber_id", barber); bl = bl.eq("barber_id", barber); ov = ov.eq("barber_id", barber); }
      const [a, b, c] = await Promise.all([wh, bl, ov]);
      if (a.error || b.error || c.error) throw a.error ?? b.error ?? c.error;
      return { hours: a.data, blocks: b.data, extra: c.data };
    },
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => {
      const { error } = await supabase.from("bookings").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["dash-bookings"] }); toast.success("Status posodobljen"); },
    onError: () => toast.error("Statusa ni bilo mogoče spremeniti"),
  });

  const name = (id: string) => barbers.find((b) => b.id === id)?.display_name ?? "—";
  const showBarberCol = isAdmin && barber === "all";

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-center gap-3">
        {(["day", "upcoming", "past"] as const).map((v) => (
          <button key={v} type="button" onClick={() => setView(v)} className={`${smallBtn} ${view === v ? "!border-gold !text-gold" : ""}`}>{{ day: "Dan", upcoming: "Prihajajoči", past: "Pretekli" }[v]}</button>
        ))}
        {isAdmin && (
          <select value={barber} onChange={(e) => setBarber(e.target.value)} className="border border-border bg-background px-3 py-1.5 text-xs text-ivory">
            <option value="all">Vsi brivci</option>
            {barbers.map((b) => <option key={b.id} value={b.id}>{b.display_name}</option>)}
          </select>
        )}
      </div>

      {view === "day" && (
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4">
          <button type="button" aria-label="Prejšnji dan" onClick={() => setDay(addDays(day, -1))} className={smallBtn}><ChevronLeft className="size-4" /></button>
          <div className="min-w-0 text-center">
            <p className="font-serif text-3xl capitalize text-ivory">{format(day, "EEEE, d. MMMM", { locale: sl })}</p>
            <button type="button" onClick={() => setDay(startOfDay(new Date()))} className="mt-1 text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground hover:text-gold">Danes</button>
          </div>
          <button type="button" aria-label="Naslednji dan" onClick={() => setDay(addDays(day, 1))} className={smallBtn}><ChevronRight className="size-4" /></button>
        </div>
      )}

      {view === "day" && schedule.data && (
        <Panel title="Delovni čas in blokade">
          <ul className="grid gap-2 text-sm">
            {schedule.data.hours.length === 0 && schedule.data.extra.length === 0 && <li className="text-muted-foreground">Ta dan ni nastavljenega delovnega časa (ne dela).</li>}
            {schedule.data.hours.map((h, i) => (
              <li key={i} className="text-ivory">{showBarberCol && <span className="text-muted-foreground">{name(h.barber_id)} · </span>}{h.is_working ? `Dela ${h.start_time.slice(0, 5)} – ${h.end_time.slice(0, 5)}` : "Prost dan"}</li>
            ))}
            {schedule.data.extra.map((o) => (
              <li key={o.id} className="text-gold">{showBarberCol && <span className="text-muted-foreground">{name(o.barber_id)} · </span>}Dodatni termini {o.start_time.slice(0, 5)} – {o.end_time.slice(0, 5)} {o.note}</li>
            ))}
            {schedule.data.blocks.map((b) => (
              <li key={b.id} className="text-destructive">{showBarberCol && <span className="text-muted-foreground">{name(b.barber_id)} · </span>}Blokirano {hm(b.start_at)} – {hm(b.end_at)} {b.reason && `· ${b.reason}`}</li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title={view === "day" ? "Termini" : view === "upcoming" ? "Prihajajoči termini" : "Pretekli termini"}>
        {bookings.isLoading && <p className="text-sm text-muted-foreground">Nalaganje…</p>}
        {bookings.error && <p className="text-sm text-destructive">Terminov ni bilo mogoče naložiti.</p>}
        {bookings.data?.length === 0 && <p className="text-sm text-muted-foreground">Ni terminov.</p>}
        <ul className="divide-y divide-border">
          {bookings.data?.map((b) => (
            <li key={b.id} className="grid gap-3 py-4 sm:grid-cols-[110px_minmax(0,1fr)_auto] sm:items-center">
              <span className="font-serif text-xl text-gold">{view !== "day" && <span className="block text-xs text-muted-foreground">{format(new Date(b.start_at), "d. M. yyyy")}</span>}{hm(b.start_at)}–{hm(b.end_at)}</span>
              <span className="min-w-0">
                <span className="block truncate text-ivory">{b.customer_name} <span className={`ml-2 border px-2 py-0.5 text-[0.55rem] uppercase tracking-[0.15em] ${STATUS_CLS[b.status]}`}>{STATUS_LABEL[b.status]}</span></span>
                <span className="block truncate text-xs text-muted-foreground">{b.services?.name}{showBarberCol && ` · ${name(b.barber_id)}`} · {b.customer_phone} · {b.customer_email}</span>
              </span>
              <span className="flex flex-wrap gap-2">
                {b.status === "pending" && <button type="button" className={smallBtn} onClick={() => setStatus.mutate({ id: b.id, status: "confirmed" })}>Potrdi</button>}
                {(b.status === "pending" || b.status === "confirmed") && <button type="button" className={smallBtn} onClick={() => { if (confirm("Prekličem ta termin?")) setStatus.mutate({ id: b.id, status: "cancelled" }); }}>Prekliči</button>}
                {b.status === "confirmed" && new Date(b.start_at) < new Date() && (
                  <>
                    <button type="button" className={smallBtn} onClick={() => setStatus.mutate({ id: b.id, status: "completed" })}>Opravljeno</button>
                    <button type="button" className={smallBtn} onClick={() => setStatus.mutate({ id: b.id, status: "no_show" })}>Ni prišel</button>
                  </>
                )}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
