import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, LayoutGrid, Users, Scissors, Settings, LogOut } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { barbers, services, sampleTimes } from "@/lib/site-data";

export const Route = createFileRoute("/nadzorna-plosca")({
  head: () => ({
    meta: [
      { title: "Nadzorna plošča (koncept) — MOSELLA STUDIO" },
      { name: "description", content: "Koncept nadzorne plošče za brivce in administratorje." },
      { property: "og:title", content: "Nadzorna plošča — MOSELLA STUDIO" },
      { property: "og:description", content: "Koncept nadzorne plošče." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

const navItems = [
  { icon: LayoutGrid, label: "Pregled" },
  { icon: CalendarDays, label: "Urnik" },
  { icon: Users, label: "Stranke" },
  { icon: Scissors, label: "Storitve" },
  { icon: Settings, label: "Nastavitve" },
];

// Primer podatkov — samo za prikaz koncepta.
const agenda = sampleTimes.slice(0, 7).map((t, i) => ({
  time: t,
  client: `Stranka ${String(i + 1).padStart(2, "0")}`,
  service: services[i % services.length]!.name,
  barber: barbers[i % barbers.length]!.name,
}));

function Dashboard() {
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="border-b border-sidebar-border bg-sidebar p-6 lg:flex lg:min-h-svh lg:flex-col lg:border-r lg:border-b-0">
        <Logo />
        <nav className="mt-8 flex gap-2 overflow-x-auto lg:mt-14 lg:flex-col">
          {navItems.map((n, i) => (
            <span key={n.label} className={`flex shrink-0 items-center gap-3 px-4 py-3 text-xs uppercase tracking-[0.18em] ${i === 0 ? "bg-sidebar-accent text-gold" : "text-muted-foreground"}`}>
              <n.icon className="size-4" />{n.label}
            </span>
          ))}
        </nav>
        <Link to="/" className="mt-auto hidden items-center gap-3 px-4 py-3 text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-ivory lg:flex"><LogOut className="size-4" />Nazaj na spletno stran</Link>
      </aside>
      <main className="p-6 lg:p-12">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <p className="eyebrow">Dashboard — koncept</p>
            <h1 className="mt-3 text-4xl text-ivory sm:text-5xl">Dober dan.</h1>
          </div>
          <span className="border border-gold/40 px-3 py-1.5 text-[0.6rem] uppercase tracking-[0.25em] text-gold">Demo podatki</span>
        </div>
        <div className="mt-10 grid gap-px border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
          {[["Današnji termini", "[00]"], ["Prosti termini", "[00]"], ["Ta teden", "[00]"], ["Promet (teden)", "[000] €"]].map(([l, v]) => (
            <div key={l} className="bg-background p-6">
              <p className="text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">{l}</p>
              <p className="mt-4 font-serif text-4xl text-ivory">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-10 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section className="border border-border">
            <div className="flex items-center justify-between border-b border-border px-6 py-5">
              <h2 className="text-2xl text-ivory">Današnji urnik</h2>
              <span className="text-[0.6rem] uppercase tracking-[0.2em] text-muted-foreground">Primer</span>
            </div>
            <ul>
              {agenda.map((a) => (
                <li key={a.time} className="grid grid-cols-[64px_minmax(0,1fr)] gap-4 border-b border-border px-6 py-4 last:border-0 sm:grid-cols-[72px_minmax(0,1fr)_auto]">
                  <span className="font-serif text-xl text-gold">{a.time}</span>
                  <span className="min-w-0"><span className="block truncate text-ivory">{a.client}</span><span className="block truncate text-xs text-muted-foreground">{a.service}</span></span>
                  <span className="hidden text-xs uppercase tracking-[0.15em] text-muted-foreground sm:block">{a.barber}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="border border-border">
            <div className="border-b border-border px-6 py-5"><h2 className="text-2xl text-ivory">Ekipa</h2></div>
            <ul>
              {barbers.map((b) => (
                <li key={b.id} className="flex items-center gap-4 border-b border-border px-6 py-4 last:border-0">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border font-serif text-gold">{b.name.slice(-2)}</span>
                  <span className="min-w-0"><span className="block text-ivory">{b.name}</span><span className="block text-xs text-muted-foreground">{b.role}</span></span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
