import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createBarberAccount, setBarberActive } from "@/lib/staff.functions";
import { Field, Panel, inputCls, smallBtn } from "./ui";

const fail = () => toast.error("Shranjevanje ni uspelo");

export function TeamTab() {
  const qc = useQueryClient();
  const router = useRouter();
  const createAccount = useServerFn(createBarberAccount);
  const setActive = useServerFn(setBarberActive);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["dash-barbers"] }); router.invalidate(); };
  const q = useQuery({
    queryKey: ["dash-barbers", "full"],
    queryFn: async () => {
      const { data, error } = await supabase.from("barbers").select("id, profile_id, display_name, title, bio, specialties, is_active, sort_order").order("sort_order").order("created_at");
      if (error) throw error;
      return data;
    },
  });
  const [n, setN] = useState({ display_name: "", title: "Barber" });
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("barbers").insert({ display_name: n.display_name.trim(), title: n.title.trim(), sort_order: (q.data?.length ?? 0) + 1 });
      if (error) throw error;
    },
    onSuccess: () => { refresh(); setN({ display_name: "", title: "Barber" }); toast.success("Brivec dodan. Nastavite mu delovni čas v zavihku Urnik."); },
    onError: fail,
  });
  return (
    <div className="grid gap-8">
      <Panel title="Dodaj brivca">
        <form className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
          <Field label="Ime za prikaz"><input required maxLength={80} value={n.display_name} onChange={(e) => setN({ ...n, display_name: e.target.value })} className={inputCls} /></Field>
          <Field label="Naziv"><input maxLength={60} value={n.title} onChange={(e) => setN({ ...n, title: e.target.value })} className={inputCls} /></Field>
          <button type="submit" className={smallBtn} disabled={add.isPending}>Dodaj</button>
        </form>
      </Panel>
      {q.data?.length === 0 && <p className="text-sm text-muted-foreground">Ni še nobenega brivca. Dokler ga ne dodate in mu ne nastavite delovnega časa, stranke ne vidijo prostih terminov.</p>}
      {q.data?.map((b) => <BarberCard key={b.id} b={b} refresh={refresh} createAccount={createAccount} setActive={setActive} />)}
    </div>
  );
}

type BarberRow = { id: string; profile_id: string | null; display_name: string; title: string; bio: string; specialties: string[]; is_active: boolean; sort_order: number };

function BarberCard({ b, refresh, createAccount, setActive }: {
  b: BarberRow; refresh: () => void;
  createAccount: (o: { data: { barberId: string; email: string; password: string; fullName: string } }) => Promise<{ ok: boolean; error?: string }>;
  setActive: (o: { data: { barberId: string; active: boolean } }) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [f, setF] = useState({ display_name: b.display_name, title: b.title, bio: b.bio, specialties: b.specialties.join(", ") });
  const [acc, setAcc] = useState({ email: "", password: "" });
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("barbers").update({ display_name: f.display_name.trim(), title: f.title.trim(), bio: f.bio, specialties: f.specialties.split(",").map((s) => s.trim()).filter(Boolean) }).eq("id", b.id);
      if (error) throw error;
    },
    onSuccess: () => { refresh(); toast.success("Shranjeno"); },
    onError: fail,
  });
  const toggle = useMutation({
    mutationFn: () => setActive({ data: { barberId: b.id, active: !b.is_active } }),
    onSuccess: (r) => { if (r.ok) { refresh(); toast.success(b.is_active ? "Brivec deaktiviran" : "Brivec aktiviran"); } else toast.error(r.error ?? "Napaka"); },
    onError: fail,
  });
  const account = useMutation({
    mutationFn: () => createAccount({ data: { barberId: b.id, email: acc.email.trim(), password: acc.password, fullName: f.display_name } }),
    onSuccess: (r) => { if (r.ok) { refresh(); toast.success("Račun ustvarjen. Brivcu sporočite e-pošto in geslo."); } else toast.error(r.error ?? "Napaka"); },
    onError: () => toast.error("Preverite e-pošto in geslo (najmanj 8 znakov)."),
  });
  return (
    <Panel title={b.display_name} action={<button type="button" className={smallBtn} disabled={toggle.isPending} onClick={() => toggle.mutate()}>{b.is_active ? "Deaktiviraj" : "Aktiviraj"}</button>}>
      {!b.is_active && <p className="mb-4 text-xs uppercase tracking-[0.2em] text-destructive">Neaktiven — ni viden na spletni strani in se ne more prijaviti</p>}
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <Field label="Ime za prikaz"><input required maxLength={80} value={f.display_name} onChange={(e) => setF({ ...f, display_name: e.target.value })} className={inputCls} /></Field>
        <Field label="Naziv"><input maxLength={60} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className={inputCls} /></Field>
        <div className="sm:col-span-2"><Field label="Opis"><textarea rows={2} maxLength={1000} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} className={inputCls} /></Field></div>
        <div className="sm:col-span-2"><Field label="Specialnosti (ločene z vejico)"><input value={f.specialties} onChange={(e) => setF({ ...f, specialties: e.target.value })} className={inputCls} /></Field></div>
        <div><button type="submit" className={smallBtn} disabled={save.isPending}>Shrani</button></div>
      </form>
      <div className="mt-6 border-t border-border pt-6">
        {b.profile_id ? <p className="text-sm text-muted-foreground">Ta brivec ima svoj račun za prijavo.</p> : (
          <form className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); account.mutate(); }}>
            <Field label="E-pošta za prijavo"><input type="email" required value={acc.email} onChange={(e) => setAcc({ ...acc, email: e.target.value })} className={inputCls} /></Field>
            <Field label="Začasno geslo (min. 8 znakov)"><input type="text" required minLength={8} value={acc.password} onChange={(e) => setAcc({ ...acc, password: e.target.value })} className={inputCls} /></Field>
            <button type="submit" className={smallBtn} disabled={account.isPending}>Ustvari račun</button>
          </form>
        )}
      </div>
    </Panel>
  );
}

type Svc = { id: string; name: string; category: string; description: string; duration_minutes: number; price: number; is_active: boolean; sort_order: number };

export function ServicesTab() {
  const qc = useQueryClient();
  const router = useRouter();
  const refresh = () => { qc.invalidateQueries({ queryKey: ["dash-services"] }); router.invalidate(); };
  const q = useQuery({
    queryKey: ["dash-services"],
    queryFn: async () => {
      const { data, error } = await supabase.from("services").select("id, name, category, description, duration_minutes, price, is_active, sort_order").order("sort_order");
      if (error) throw error;
      return data.map((s) => ({ ...s, price: Number(s.price) }));
    },
  });
  const blank = { name: "", category: "", description: "", duration_minutes: 30, price: 0 };
  const [n, setN] = useState(blank);
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("services").insert({ ...n, name: n.name.trim(), sort_order: (q.data?.length ?? 0) + 1 });
      if (error) throw error;
    },
    onSuccess: () => { refresh(); setN(blank); toast.success("Storitev dodana"); },
    onError: fail,
  });
  return (
    <div className="grid gap-8">
      <Panel title="Dodaj storitev">
        <ServiceForm v={n} set={setN} onSubmit={() => add.mutate()} busy={add.isPending} label="Dodaj" />
      </Panel>
      {q.data?.map((s) => <ServiceCard key={s.id} s={s} refresh={refresh} />)}
    </div>
  );
}

type SvcForm = { name: string; category: string; description: string; duration_minutes: number; price: number };

function ServiceForm({ v, set, onSubmit, busy, label }: { v: SvcForm; set: (v: SvcForm) => void; onSubmit: () => void; busy: boolean; label: string }) {
  return (
    <form className="grid gap-4 sm:grid-cols-4" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
      <Field label="Ime"><input required maxLength={80} value={v.name} onChange={(e) => set({ ...v, name: e.target.value })} className={inputCls} /></Field>
      <Field label="Kategorija"><input maxLength={40} value={v.category} onChange={(e) => set({ ...v, category: e.target.value })} className={inputCls} /></Field>
      <Field label="Trajanje (min)"><input type="number" required min={30} max={480} step={30} value={v.duration_minutes} onChange={(e) => set({ ...v, duration_minutes: Number(e.target.value) })} className={inputCls} /></Field>
      <Field label="Cena (€)"><input type="number" required min={0} step="0.5" value={v.price} onChange={(e) => set({ ...v, price: Number(e.target.value) })} className={inputCls} /></Field>
      <div className="sm:col-span-4"><Field label="Opis"><input maxLength={1000} value={v.description} onChange={(e) => set({ ...v, description: e.target.value })} className={inputCls} /></Field></div>
      <div><button type="submit" className={smallBtn} disabled={busy}>{label}</button></div>
    </form>
  );
}

function ServiceCard({ s, refresh }: { s: Svc; refresh: () => void }) {
  const [f, setF] = useState<SvcForm>({ name: s.name, category: s.category, description: s.description, duration_minutes: s.duration_minutes, price: s.price });
  const save = useMutation({
    mutationFn: async (patch: Partial<Svc>) => { const { error } = await supabase.from("services").update(patch).eq("id", s.id); if (error) throw error; },
    onSuccess: () => { refresh(); toast.success("Shranjeno"); },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("services").delete().eq("id", s.id); if (error) throw error; },
    onSuccess: () => { refresh(); toast.success("Storitev odstranjena"); },
    onError: () => toast.error("Storitev ima rezervacije, zato je ni mogoče izbrisati. Skrijte jo."),
  });
  return (
    <Panel title={s.name} action={
      <span className="flex gap-2">
        <button type="button" className={smallBtn} onClick={() => save.mutate({ is_active: !s.is_active })}>{s.is_active ? "Skrij" : "Prikaži"}</button>
        <button type="button" className={smallBtn} onClick={() => { if (confirm(`Izbrišem storitev ${s.name}?`)) remove.mutate(); }}>Izbriši</button>
      </span>
    }>
      {!s.is_active && <p className="mb-4 text-xs uppercase tracking-[0.2em] text-destructive">Skrito — stranke je ne vidijo</p>}
      <ServiceForm v={f} set={setF} onSubmit={() => save.mutate({ ...f, name: f.name.trim() })} busy={save.isPending} label="Shrani" />
    </Panel>
  );
}

export function SettingsTab() {
  const router = useRouter();
  const q = useQuery({
    queryKey: ["dash-settings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("app_settings").select("key, value");
      if (error) throw error;
      return data;
    },
  });
  const [contact, setContact] = useState({ address: "", city: "", phone: "", email: "" });
  const [hours, setHours] = useState<{ day: string; time: string }[]>([]);
  useEffect(() => {
    if (!q.data) return;
    const c = q.data.find((x) => x.key === "contact")?.value;
    const h = q.data.find((x) => x.key === "opening_hours")?.value;
    if (c && typeof c === "object" && !Array.isArray(c)) setContact((p) => ({ ...p, ...(c as Record<string, string>) }));
    if (Array.isArray(h)) setHours(h as { day: string; time: string }[]);
  }, [q.data]);
  const save = useMutation({
    mutationFn: async () => {
      const now = new Date().toISOString();
      const { error } = await supabase.from("app_settings").upsert([
        { key: "contact", value: contact, updated_at: now },
        { key: "opening_hours", value: hours.filter((h) => h.day.trim()), updated_at: now },
      ]);
      if (error) throw error;
    },
    onSuccess: () => { router.invalidate(); toast.success("Nastavitve shranjene"); },
    onError: fail,
  });
  return (
    <div className="grid gap-8">
      <Panel title="Kontaktni podatki" action={<button type="button" className={smallBtn} disabled={save.isPending} onClick={() => save.mutate()}>Shrani vse</button>}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Naslov"><input value={contact.address} onChange={(e) => setContact({ ...contact, address: e.target.value })} className={inputCls} /></Field>
          <Field label="Pošta in kraj"><input value={contact.city} onChange={(e) => setContact({ ...contact, city: e.target.value })} className={inputCls} /></Field>
          <Field label="Telefon"><input value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} className={inputCls} /></Field>
          <Field label="E-pošta"><input value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} className={inputCls} /></Field>
        </div>
      </Panel>
      <Panel title="Delovni čas studia (prikaz na strani)" action={<button type="button" className={smallBtn} onClick={() => setHours([...hours, { day: "", time: "" }])}>Dodaj vrstico</button>}>
        <p className="mb-4 text-xs text-muted-foreground">To je besedilo na spletni strani. Dejanske proste termine določa delovni čas vsakega brivca v zavihku Urnik.</p>
        <ul className="grid gap-3">
          {hours.map((h, i) => (
            <li key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-3">
              <input aria-label="Dan" placeholder="Dan" value={h.day} onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, day: e.target.value } : x)))} className={inputCls} />
              <input aria-label="Ure" placeholder="09:00 – 20:00" value={h.time} onChange={(e) => setHours(hours.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)))} className={inputCls} />
              <button type="button" className={smallBtn} onClick={() => setHours(hours.filter((_, j) => j !== i))}>Odstrani</button>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
