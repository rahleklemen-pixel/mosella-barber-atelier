import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { format } from "date-fns";
import { sl } from "date-fns/locale";
import { Check, ArrowLeft, ArrowRight, Users, User, Loader2 } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { getBookingOptions, getSlots, createBooking } from "@/lib/booking.functions";

const slug = (v: string) => v.toLowerCase().replace(/&/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const timeFmt = new Intl.DateTimeFormat("sl-SI", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Ljubljana" });

type Search = { brivec?: string; storitev?: string };

export const Route = createFileRoute("/rezervacija")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const out: Search = {};
    if (typeof search["brivec"] === "string") out.brivec = search["brivec"];
    if (typeof search["storitev"] === "string") out.storitev = search["storitev"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "Rezervacija — MOSELLA STUDIO" },
      { name: "description", content: "Rezervirajte termin v studiu MOSELLA STUDIO v nekaj korakih, brez registracije." },
      { property: "og:title", content: "Rezervacija — MOSELLA STUDIO" },
      { property: "og:description", content: "Rezervirajte termin v nekaj korakih, brez registracije." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BookingPage,
});

const steps = ["Brivec", "Storitev", "Datum", "Ura", "Podatki"];
const ANY = "any";

function BookingPage() {
  const search = Route.useSearch();
  const fetchOptions = useServerFn(getBookingOptions);
  const fetchSlots = useServerFn(getSlots);
  const book = useServerFn(createBooking);
  const options = useQuery({ queryKey: ["booking-options"], queryFn: () => fetchOptions() });
  const services = options.data?.services ?? [];
  const barbers = options.data?.barbers ?? [];

  const [step, setStep] = useState(search.brivec ? (search.storitev ? 2 : 1) : 0);
  const [barber, setBarber] = useState<string | undefined>(search.brivec);
  const [serviceSel, setService] = useState<string | undefined>();
  const [date, setDate] = useState<Date | undefined>();
  const [time, setTime] = useState<string | undefined>();
  const [form, setForm] = useState({ name: "", email: "", phone: "", website: "" });
  const [requestKey] = useState(() => crypto.randomUUID());

  const service = serviceSel ?? services.find((s) => s.id === search.storitev || slug(s.name) === search.storitev)?.id;
  const svc = services.find((s) => s.id === service);
  const barberId = barber && barber !== ANY && barbers.some((b) => b.id === barber) ? barber : null;
  const brb = barber === ANY ? "Kateri koli prost brivec" : barbers.find((b) => b.id === barber)?.display_name;
  const day = date ? format(date, "yyyy-MM-dd") : undefined;

  const slots = useQuery({
    queryKey: ["slots", barberId, service, day],
    queryFn: () => fetchSlots({ data: { barberId, serviceId: service!, day: day! } }),
    enabled: step === 3 && !!service && !!day,
  });

  const mutation = useMutation({
    mutationFn: () => book({ data: { barberId, serviceId: service!, start: time!, name: form.name, email: form.email.trim(), phone: form.phone, requestKey, website: form.website } }),
  });

  const validBarber = barber === ANY || !!barberId;
  const canNext = [validBarber, !!service, !!date, !!time, !!(form.name.trim().length >= 2 && /.+@.+\..+/.test(form.email) && form.phone.trim().length >= 6)][step];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const maxDay = new Date(today); maxDay.setDate(maxDay.getDate() + 90);

  const submit = () => mutation.mutate();
  const result = mutation.data;

  if (result?.ok) {
    return (
      <main className="pt-32 pb-24">
        <div className="mx-auto max-w-2xl px-6 text-center animate-rise">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full border border-gold text-gold"><Check className="size-7" /></span>
          <p className="eyebrow mt-8">Rezervacija potrjena</p>
          <h1 className="mt-5 text-5xl text-ivory">Se vidimo kmalu.</h1>
          <p className="mt-6 text-muted-foreground">{svc?.name} · {date ? format(date, "EEEE, d. MMMM yyyy", { locale: sl }) : ""} ob {time ? timeFmt.format(new Date(time)) : ""}</p>
          <p className="mt-2 text-xs uppercase tracking-[0.2em] text-muted-foreground">Potrditveno e-sporočilo še ni vklopljeno</p>
          <Link to="/" className="btn-gold mt-12">Nazaj na začetno stran</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="pt-32 pb-24">
      <div className="mx-auto max-w-6xl px-6 lg:px-10">
        <p className="eyebrow">Book Appointment</p>
        <h1 className="mt-5 text-5xl text-ivory sm:text-6xl">Rezervirajte svoj termin.</h1>
        <p className="mt-4 text-sm text-muted-foreground">Brez registracije. Traja manj kot minuto.</p>

        <ol className="mt-12 grid grid-cols-5 gap-2">
          {steps.map((s, i) => (
            <li key={s}>
              <button type="button" disabled={i > step} onClick={() => setStep(i)} className="w-full text-left disabled:cursor-default">
                <span className={`block h-px w-full transition-colors duration-500 ${i <= step ? "bg-gold" : "bg-border"}`} />
                <span className={`mt-3 block text-[0.6rem] uppercase tracking-[0.2em] sm:text-[0.65rem] ${i === step ? "text-gold" : i < step ? "text-ivory/80" : "text-muted-foreground"}`}>
                  <span className="hidden sm:inline">{String(i + 1).padStart(2, "0")} </span>{s}
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div key={step} className="animate-rise min-w-0">
            {options.isLoading && <p className="flex items-center gap-3 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Nalaganje…</p>}
            {options.data?.error && <p className="text-sm text-destructive">{options.data.error}</p>}
            {step === 0 && !options.isLoading && barbers.length === 0 && <p className="mb-6 text-xs uppercase tracking-[0.2em] text-muted-foreground">Ekipa še ni objavljena — izberite katerega koli prostega brivca</p>}
            {step === 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Choice active={barber === ANY} onClick={() => { setBarber(ANY); setTime(undefined); }} icon={<Users className="size-5" />} title="Kateri koli prost brivec" sub="Najhitrejši razpoložljiv termin" />
                {barbers.map((b) => (
                  <Choice key={b.id} active={barber === b.id} onClick={() => { setBarber(b.id); setTime(undefined); }} icon={<User className="size-5" />} title={b.display_name} sub={b.title} />
                ))}
              </div>
            )}
            {step === 1 && (
              <div className="grid gap-4">
                {services.map((s) => (
                  <Choice key={s.id} active={service === s.id} onClick={() => { setService(s.id); setTime(undefined); }} title={s.name} sub={`${s.duration_minutes} min · ${s.category}`} right={<span className="font-serif text-2xl text-gold">{s.price} €</span>} />
                ))}
              </div>
            )}
            {step === 2 && (
              <div className="inline-block border border-border bg-card p-4">
                <Calendar mode="single" selected={date} onSelect={(d) => { setDate(d); setTime(undefined); mutation.reset(); }} locale={sl} weekStartsOn={1} disabled={[{ before: today }, { after: maxDay }]} className="pointer-events-auto p-3" />
              </div>
            )}
            {step === 3 && (
              <div>
                {slots.isLoading && <p className="flex items-center gap-3 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Iščem proste termine…</p>}
                {slots.data?.error && <p className="text-sm text-destructive">{slots.data.error}</p>}
                {slots.data && !slots.data.error && slots.data.slots.length === 0 && (
                  <p className="text-sm text-muted-foreground">Za ta dan ni prostih terminov. Izberite drug datum.</p>
                )}
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {slots.data?.slots.map((t) => (
                    <button key={t} type="button" onClick={() => setTime(t)} className={`border py-4 text-sm tracking-wider transition-colors ${time === t ? "border-gold bg-gold text-primary-foreground" : "border-border text-ivory hover:border-gold/60"}`}>{timeFmt.format(new Date(t))}</button>
                  ))}
                </div>
              </div>
            )}
            {step === 4 && (
              <div className="grid max-w-lg gap-6">
                {([["name", "Ime in priimek", "text", "name"], ["email", "E-pošta", "email", "email"], ["phone", "Telefon", "tel", "tel"]] as const).map(([k, l, t, ac]) => (
                  <label key={k} className="block">
                    <span className="eyebrow">{l}</span>
                    <input type={t} autoComplete={ac} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className="mt-3 w-full border-0 border-b border-input bg-transparent py-3 text-lg text-ivory outline-hidden transition-colors focus:border-gold" />
                  </label>
                ))}
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="absolute -left-[9999px] size-px opacity-0" />
                {result && !result.ok && <p className="text-sm text-destructive">{result.error}</p>}
                {mutation.isError && <p className="text-sm text-destructive">Preverite vnesene podatke in poskusite znova.</p>}
              </div>
            )}

            <div className="mt-12 flex items-center justify-between gap-4">
              {step > 0 ? (
                <button type="button" onClick={() => setStep(step - 1)} className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-ivory"><ArrowLeft className="size-4" /> Nazaj</button>
              ) : <Link to="/" className="text-xs uppercase tracking-[0.2em] text-muted-foreground hover:text-ivory">Prekliči</Link>}
              {step < 4 ? (
                <button type="button" disabled={!canNext} onClick={() => setStep(step + 1)} className="btn-gold">Naprej <ArrowRight className="size-4" /></button>
              ) : (
                <button type="button" disabled={!canNext || mutation.isPending} onClick={submit} className="btn-gold">{mutation.isPending ? "Pošiljam…" : "Potrdi rezervacijo"}</button>
              )}
            </div>
          </div>

          <aside className="h-fit border border-border bg-card p-8 lg:sticky lg:top-28">
            <p className="eyebrow">Povzetek</p>
            <dl className="mt-6 space-y-5 text-sm">
              <Row k="Brivec" v={brb} />
              <Row k="Storitev" v={svc?.name} />
              <Row k="Datum" v={date ? format(date, "EEEE, d. MMMM yyyy", { locale: sl }) : undefined} />
              <Row k="Ura" v={time ? timeFmt.format(new Date(time)) : undefined} />
            </dl>
            <div className="mt-8 flex items-end justify-between border-t border-border pt-6">
              <span className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Skupaj</span>
              <span className="font-serif text-4xl text-gold">{svc ? `${svc.price} €` : "—"}</span>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

function Row({ k, v }: { k: string; v: string | undefined }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="min-w-0 text-right text-ivory">{v ?? "—"}</dd>
    </div>
  );
}

function Choice({ active, onClick, title, sub, icon, right }: { active: boolean; onClick: () => void; title: string; sub: string; icon?: React.ReactNode; right?: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-5 border p-6 text-left transition-all duration-300 ${active ? "border-gold bg-card" : "border-border hover:border-gold/50"}`}>
      {icon ? <span className={`flex size-11 items-center justify-center rounded-full border ${active ? "border-gold text-gold" : "border-border text-muted-foreground"}`}>{icon}</span> : <span />}
      <span className="min-w-0">
        <span className="block font-serif text-2xl text-ivory">{title}</span>
        <span className="mt-1 block text-xs uppercase tracking-[0.15em] text-muted-foreground">{sub}</span>
      </span>
      {right ?? <span className={`flex size-6 items-center justify-center rounded-full border ${active ? "border-gold bg-gold text-primary-foreground" : "border-border"}`}>{active && <Check className="size-3.5" />}</span>}
    </button>
  );
}
