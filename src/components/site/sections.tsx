import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Clock, MapPin, Phone, Mail, User } from "lucide-react";
import { useSiteContent } from "@/hooks/use-site-content";
import interior from "@/assets/studio-interior.jpg";
import tools from "@/assets/barber-tools.jpg";

export function SectionHeading({ eyebrow, title, intro }: { eyebrow: string; title: string; intro?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-5 text-4xl leading-[1.05] text-ivory sm:text-5xl lg:text-6xl">{title}</h2>
      {intro && <p className="mt-6 text-base leading-relaxed text-muted-foreground">{intro}</p>}
    </div>
  );
}

export function PageIntro({ eyebrow, title, intro }: { eyebrow: string; title: string; intro: string }) {
  return (
    <section className="border-b border-border pt-40 pb-20">
      <div className="mx-auto max-w-7xl px-6 lg:px-10 animate-rise">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="mt-6 max-w-4xl text-5xl leading-[1] text-ivory sm:text-7xl">{title}</h1>
        <p className="mt-8 max-w-xl text-muted-foreground">{intro}</p>
      </div>
    </section>
  );
}

export function ServicesSection() {
  const { services } = useSiteContent();
  return (
    <section className="py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow="Storitve" title="Ritual natančnosti." intro="Vsaka storitev vključuje posvet, premium izdelke in pozornost do zadnjega detajla." />
          
        </div>
        {services.length === 0 && <p className="mt-16 text-sm text-muted-foreground">Cenik bo kmalu objavljen.</p>}
        <div className="mt-16 grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <article key={s.id} className="group relative flex flex-col bg-background p-8 transition-colors duration-500 hover:bg-card lg:p-10">
              <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.25em] text-muted-foreground">
                <span>{String(i + 1).padStart(2, "0")} — {s.category}</span>
                <span className="flex items-center gap-1.5"><Clock className="size-3" />{s.duration_minutes} min</span>
              </div>
              <h3 className="mt-10 text-3xl text-ivory">{s.name}</h3>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-muted-foreground">{s.description}</p>
              <div className="mt-10 flex items-end justify-between border-t border-border pt-6">
                <span className="font-serif text-4xl text-gold">{s.price}<span className="ml-1 text-xl">€</span></span>
                <Link to="/rezervacija" search={{ storitev: s.id }} className="flex items-center gap-1 text-[0.65rem] uppercase tracking-[0.25em] text-ivory/70 transition-colors group-hover:text-gold">
                  Rezerviraj <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BarbersSection() {
  const { barbers } = useSiteContent();
  return (
    <section className="border-t border-border bg-charcoal/30 py-24 lg:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <SectionHeading eyebrow="Meet Our Barbers" title="Mojstri svojega obrti." intro="Ekipa izkušenih brivcev, ki združujejo klasično tehniko in sodoben občutek za slog." />
        {barbers.length === 0 && <p className="mt-16 text-sm text-muted-foreground">Ekipo bomo predstavili kmalu.</p>}
        <div className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
          {barbers.map((b, i) => (
            <article key={b.id} className="group">
              <div className="relative aspect-[4/5] overflow-hidden border border-border bg-card">
                {b.photo_url ? <img src={b.photo_url} alt={b.display_name} loading="lazy" className="absolute inset-0 size-full object-cover" /> : (
                  <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/60"><User className="size-16 stroke-[0.75]" /></div>
                )}
                <span className="absolute left-5 top-5 font-serif text-5xl text-gold/30">{String(i + 1).padStart(2, "0")}</span>
                <div className="absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-background/80 to-transparent" />
              </div>
              <div className="mt-6 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="eyebrow">{b.title}</p>
                  <h3 className="mt-2 text-3xl text-ivory">{b.display_name}</h3>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{b.bio}</p>
              <p className="mt-3 text-xs uppercase tracking-[0.2em] text-ivory/60">{b.specialties.join(" · ")}</p>
              <Link to="/rezervacija" search={{ brivec: b.id }} className="btn-line mt-6 w-full">Rezerviraj pri {b.display_name}</Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutSection() {
  return (
    <section className="py-24 lg:py-32">
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-6 lg:grid-cols-12 lg:px-10">
        <div className="relative lg:col-span-6">
          <img src={interior} alt="Notranjost studia z usnjenim brivskim stolom" loading="lazy" width={1024} height={1280} className="aspect-[4/5] w-full object-cover" />
          <img src={tools} alt="Brivsko orodje na črnem marmorju" loading="lazy" width={1024} height={1280} className="absolute -bottom-10 -right-4 hidden aspect-[4/5] w-2/5 border-8 border-background object-cover sm:block lg:-right-10" />
        </div>
        <div className="lg:col-span-5 lg:col-start-8">
          <SectionHeading eyebrow="O nas" title="Tišina, natančnost, značaj." />
          <div className="mt-8 space-y-5 text-muted-foreground leading-relaxed">
            <p>MOSELLA STUDIO je zasebni brivski atelje, zasnovan za moške, ki cenijo čas, diskretnost in brezhibno izvedbo. Vsak obisk je umirjen ritual — brez naglice, brez kompromisov.</p>
            <p>Združujemo evropsko tradicijo brivstva s sodobnimi tehnikami in izbranimi izdelki za nego. (Primer besedila — zamenjajte z zgodbo studia.)</p>
          </div>
          <dl className="mt-12 grid grid-cols-3 gap-6 border-t border-border pt-8">
            {[["[00]", "Let izkušenj"], ["[00]", "Brivcev"], ["1", "Standard"]].map(([v, l]) => (
              <div key={l}><dt className="font-serif text-4xl text-gold">{v}</dt><dd className="mt-2 text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">{l}</dd></div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

export function ContactSection() {
  const { contact: studio, hours } = useSiteContent();
  return (
    <section className="border-t border-border py-24 lg:py-32">
      <div className="mx-auto grid max-w-7xl gap-16 px-6 lg:grid-cols-2 lg:px-10">
        <div>
          <SectionHeading eyebrow="Kontakt & lokacija" title="Obiščite studio." intro="Podatki spodaj so začasni in bodo zamenjani s pravimi." />
          <ul className="mt-12 space-y-6">
            {[
              [MapPin, `${studio.address}, ${studio.city}`],
              [Phone, studio.phone],
              [Mail, studio.email],
            ].map(([Icon, text], i) => {
              const I = Icon as typeof MapPin;
              return (
                <li key={i} className="flex items-center gap-5 border-b border-border pb-6 text-ivory/90">
                  <I className="size-4 shrink-0 text-gold" /><span className="min-w-0">{text as string}</span>
                </li>
              );
            })}
          </ul>
          <div className="mt-10">
            <p className="eyebrow">Delovni čas</p>
            <ul className="mt-5 space-y-3 text-sm">
              {hours.map((h) => (
                <li key={h.day} className="flex justify-between gap-4 text-muted-foreground"><span>{h.day}</span><span className="text-ivory">{h.time}</span></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="relative min-h-[420px] overflow-hidden border border-border bg-card">
          <div className="absolute inset-0 opacity-30" style={{ backgroundImage: "linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)", backgroundSize: "48px 48px" }} />
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-center">
            <span className="flex size-14 items-center justify-center rounded-full border border-gold/50"><MapPin className="size-5 text-gold" /></span>
            <p className="font-serif text-2xl text-ivory">Zemljevid lokacije</p>
            <p className="text-[0.6rem] uppercase tracking-[0.3em] text-muted-foreground">Placeholder — dodan v naslednji fazi</p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CtaBand() {
  return (
    <section className="border-t border-border py-24 text-center">
      <div className="mx-auto max-w-3xl px-6">
        <p className="eyebrow">Rezervacija</p>
        <h2 className="mt-6 text-5xl text-ivory sm:text-6xl">Your chair is waiting.</h2>
        <p className="mt-6 text-muted-foreground">Izberite brivca, storitev in termin — brez registracije.</p>
        <Link to="/rezervacija" className="btn-gold mt-10">Book Appointment</Link>
      </div>
    </section>
  );
}
