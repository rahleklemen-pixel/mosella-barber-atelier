import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Field, Panel, inputCls, smallBtn, WEEKDAYS } from "./ui";

type Hour = { weekday: number; start_time: string; end_time: string; is_working: boolean };

export function ScheduleTab({ barbers, isAdmin, ownBarberId }: { barbers: { id: string; display_name: string }[]; isAdmin: boolean; ownBarberId: string | null }) {
  const [barber, setBarber] = useState<string>(ownBarberId ?? barbers[0]?.id ?? "");
  useEffect(() => { if (!barber && barbers[0]) setBarber(barbers[0].id); }, [barbers, barber]);
  if (!barber) return <p className="text-sm text-muted-foreground">{isAdmin ? "Najprej dodajte brivca v zavihku Ekipa." : "Vaš račun še ni povezan s profilom brivca. Prosite administratorja, da vas poveže."}</p>;
  return (
    <div className="grid gap-8">
      {isAdmin && (
        <Field label="Brivec">
          <select value={barber} onChange={(e) => setBarber(e.target.value)} className="border border-border bg-background px-3 py-2 text-sm text-ivory">
            {barbers.map((b) => <option key={b.id} value={b.id}>{b.display_name}</option>)}
          </select>
        </Field>
      )}
      <WeeklyHours key={`h-${barber}`} barberId={barber} />
      <Blocks key={`b-${barber}`} barberId={barber} />
      <ExtraWindows key={`o-${barber}`} barberId={barber} />
    </div>
  );
}

function WeeklyHours({ barberId }: { barberId: string }) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["hours", barberId],
    queryFn: async () => {
      const { data, error } = await supabase.from("working_hours").select("weekday, start_time, end_time, is_working").eq("barber_id", barberId);
      if (error) throw error;
      return data;
    },
  });
  const [rows, setRows] = useState<Hour[]>([]);
  useEffect(() => {
    if (!q.data) return;
    setRows(WEEKDAYS.map((_, i) => {
      const r = q.data.find((x) => x.weekday === i + 1);
      return r ? { ...r, start_time: r.start_time.slice(0, 5), end_time: r.end_time.slice(0, 5) } : { weekday: i + 1, start_time: "09:00", end_time: "17:00", is_working: false };
    }));
  }, [q.data]);
  const save = useMutation({
    mutationFn: async () => {
      if (rows.some((r) => r.is_working && r.end_time <= r.start_time)) throw new Error("range");
      const { error } = await supabase.from("working_hours").upsert(rows.map((r) => ({ ...r, barber_id: barberId })), { onConflict: "barber_id,weekday" });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["hours", barberId] }); qc.invalidateQueries({ queryKey: ["dash-day-schedule"] }); toast.success("Delovni čas shranjen"); },
    onError: (e) => toast.error(e instanceof Error && e.message === "range" ? "Konec mora biti za začetkom" : "Shranjevanje ni uspelo"),
  });
  const upd = (i: number, patch: Partial<Hour>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <Panel title="Tedenski delovni čas" action={<button type="button" className={smallBtn} disabled={save.isPending} onClick={() => save.mutate()}>Shrani</button>}>
      <ul className="grid gap-3">
        {rows.map((r, i) => (
          <li key={r.weekday} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[140px_auto_110px_110px]">
            <span className="text-ivory">{WEEKDAYS[i]}</span>
            <label className="flex items-center gap-2 text-xs text-muted-foreground"><input type="checkbox" checked={r.is_working} onChange={(e) => upd(i, { is_working: e.target.checked })} className="accent-[var(--gold)]" /> Dela</label>
            <input type="time" step={1800} aria-label={`${WEEKDAYS[i]} začetek`} disabled={!r.is_working} value={r.start_time} onChange={(e) => upd(i, { start_time: e.target.value })} className={inputCls} />
            <input type="time" step={1800} aria-label={`${WEEKDAYS[i]} konec`} disabled={!r.is_working} value={r.end_time} onChange={(e) => upd(i, { end_time: e.target.value })} className={inputCls} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const REASONS = ["Odmor", "Prost dan", "Dopust", "Blokiran termin", "Bolniška"];

function Blocks({ barberId }: { barberId: string }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ start: "", end: "", reason: REASONS[0]! });
  const q = useQuery({
    queryKey: ["blocks", barberId],
    queryFn: async () => {
      const { data, error } = await supabase.from("availability_blocks").select("id, start_at, end_at, reason").eq("barber_id", barberId).gte("end_at", new Date().toISOString()).order("start_at");
      if (error) throw error;
      return data;
    },
  });
  const done = () => { qc.invalidateQueries({ queryKey: ["blocks", barberId] }); qc.invalidateQueries({ queryKey: ["dash-day-schedule"] }); };
  const add = useMutation({
    mutationFn: async () => {
      const s = new Date(f.start), e = new Date(f.end);
      if (!(e > s)) throw new Error("range");
      const { error } = await supabase.from("availability_blocks").insert({ barber_id: barberId, start_at: s.toISOString(), end_at: e.toISOString(), reason: f.reason });
      if (error) throw error;
    },
    onSuccess: () => { done(); setF({ ...f, start: "", end: "" }); toast.success("Blokada dodana"); },
    onError: (e) => toast.error(e instanceof Error && e.message === "range" ? "Konec mora biti za začetkom" : "Blokade ni bilo mogoče dodati"),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("availability_blocks").delete().eq("id", id); if (error) throw error; },
    onSuccess: done,
  });
  return (
    <Panel title="Odmori, prosti dnevi in blokirani termini">
      <form className="grid gap-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
        <Field label="Od"><input type="datetime-local" required value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} className={inputCls} /></Field>
        <Field label="Do"><input type="datetime-local" required value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} className={inputCls} /></Field>
        <Field label="Razlog"><select value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} className={`${inputCls} bg-background`}>{REASONS.map((r) => <option key={r}>{r}</option>)}</select></Field>
        <button type="submit" className={smallBtn} disabled={add.isPending}>Dodaj</button>
      </form>
      <ul className="mt-6 divide-y divide-border text-sm">
        {q.data?.length === 0 && <li className="py-3 text-muted-foreground">Ni prihajajočih blokad.</li>}
        {q.data?.map((b) => (
          <li key={b.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
            <span className="min-w-0 text-ivory">{format(new Date(b.start_at), "d. M. yyyy HH:mm")} – {format(new Date(b.end_at), "d. M. yyyy HH:mm")} <span className="text-muted-foreground">· {b.reason}</span></span>
            <button type="button" className={smallBtn} onClick={() => del.mutate(b.id)}>Odstrani</button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function ExtraWindows({ barberId }: { barberId: string }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ day: "", start: "", end: "", note: "" });
  const q = useQuery({
    queryKey: ["overrides", barberId],
    queryFn: async () => {
      const { data, error } = await supabase.from("schedule_overrides").select("id, day, start_time, end_time, note").eq("barber_id", barberId).gte("day", format(new Date(), "yyyy-MM-dd")).order("day");
      if (error) throw error;
      return data;
    },
  });
  const done = () => { qc.invalidateQueries({ queryKey: ["overrides", barberId] }); qc.invalidateQueries({ queryKey: ["dash-day-schedule"] }); };
  const add = useMutation({
    mutationFn: async () => {
      if (f.end <= f.start) throw new Error("range");
      const { error } = await supabase.from("schedule_overrides").insert({ barber_id: barberId, day: f.day, start_time: f.start, end_time: f.end, note: f.note });
      if (error) throw error;
    },
    onSuccess: () => { done(); setF({ day: "", start: "", end: "", note: "" }); toast.success("Dodatni termini dodani"); },
    onError: (e) => toast.error(e instanceof Error && e.message === "range" ? "Konec mora biti za začetkom" : "Ni bilo mogoče dodati"),
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("schedule_overrides").delete().eq("id", id); if (error) throw error; },
    onSuccess: done,
  });
  return (
    <Panel title="Dodatni delovni termini">
      <p className="mb-4 text-xs text-muted-foreground">Odprite dodatne ure na določen dan (npr. delovna nedelja).</p>
      <form className="grid gap-4 sm:grid-cols-[1fr_1fr_1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
        <Field label="Datum"><input type="date" required value={f.day} onChange={(e) => setF({ ...f, day: e.target.value })} className={inputCls} /></Field>
        <Field label="Od"><input type="time" step={1800} required value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} className={inputCls} /></Field>
        <Field label="Do"><input type="time" step={1800} required value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} className={inputCls} /></Field>
        <Field label="Opomba"><input maxLength={200} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} className={inputCls} /></Field>
        <button type="submit" className={smallBtn} disabled={add.isPending}>Dodaj</button>
      </form>
      <ul className="mt-6 divide-y divide-border text-sm">
        {q.data?.length === 0 && <li className="py-3 text-muted-foreground">Ni dodatnih terminov.</li>}
        {q.data?.map((o) => (
          <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
            <span className="min-w-0 text-ivory">{format(new Date(o.day), "d. M. yyyy")} · {o.start_time.slice(0, 5)} – {o.end_time.slice(0, 5)} <span className="text-muted-foreground">{o.note}</span></span>
            <button type="button" className={smallBtn} onClick={() => del.mutate(o.id)}>Odstrani</button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
