import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Clock, Users, Scissors, Settings, LogOut, ArrowLeft } from "lucide-react";
import { Logo } from "@/components/site/Logo";
import { supabase } from "@/integrations/supabase/client";
import { useStaff } from "@/hooks/use-staff";
import { CalendarTab } from "@/components/dashboard/CalendarTab";
import { ScheduleTab } from "@/components/dashboard/ScheduleTab";
import { TeamTab, ServicesTab, SettingsTab } from "@/components/dashboard/AdminTabs";

export const Route = createFileRoute("/nadzorna-plosca")({
  head: () => ({
    meta: [
      { title: "Nadzorna plošča — MOSELLA STUDIO" },
      { name: "description", content: "Nadzorna plošča za brivce in administratorje." },
      { property: "og:title", content: "Nadzorna plošča — MOSELLA STUDIO" },
      { property: "og:description", content: "Nadzorna plošča za ekipo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

const tabs = [
  { id: "calendar", icon: CalendarDays, label: "Koledar", admin: false },
  { id: "schedule", icon: Clock, label: "Urnik", admin: false },
  { id: "team", icon: Users, label: "Ekipa", admin: true },
  { id: "services", icon: Scissors, label: "Storitve", admin: true },
  { id: "settings", icon: Settings, label: "Nastavitve", admin: true },
] as const;
type TabId = (typeof tabs)[number]["id"];

function Dashboard() {
  const staff = useStaff();
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>("calendar");
  const isAdmin = staff.roles.includes("admin");
  const hasAccess = isAdmin || !!staff.barberId;

  useEffect(() => {
    if (!staff.loading && !staff.session) navigate({ to: "/prijava" });
  }, [staff.loading, staff.session, navigate]);

  const barbers = useQuery({
    queryKey: ["dash-barbers", "list", staff.session?.user.id],
    enabled: hasAccess,
    queryFn: async () => {
      const { data, error } = await supabase.from("barbers").select("id, display_name, profile_id").order("sort_order");
      if (error) throw error;
      return isAdmin ? data : data.filter((b) => b.id === staff.barberId);
    },
  });

  const signOut = async () => { await supabase.auth.signOut(); navigate({ to: "/prijava" }); };

  if (staff.loading || !staff.session) return <div className="flex min-h-svh items-center justify-center text-sm text-muted-foreground">Nalaganje…</div>;

  if (!hasAccess) {
    return (
      <div className="flex min-h-svh items-center justify-center px-6">
        <div className="max-w-md text-center">
          <p className="eyebrow">Studio Access</p>
          <h1 className="mt-5 text-4xl text-ivory">Dostop še ni dodeljen.</h1>
          <p className="mt-4 text-sm text-muted-foreground">Prijavljeni ste kot {staff.session.user.email}. Administrator mora vašemu računu dodeliti vlogo, preden lahko uporabljate nadzorno ploščo.</p>
          <button type="button" onClick={signOut} className="btn-line mt-10">Odjava</button>
        </div>
      </div>
    );
  }

  const visible = tabs.filter((t) => !t.admin || isAdmin);
  const list = barbers.data ?? [];
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      <aside className="border-b border-sidebar-border bg-sidebar p-6 lg:flex lg:min-h-svh lg:flex-col lg:border-r lg:border-b-0">
        <Logo />
        <nav className="mt-8 flex gap-2 overflow-x-auto lg:mt-14 lg:flex-col">
          {visible.map((n) => (
            <button key={n.id} type="button" onClick={() => setTab(n.id)} className={`flex shrink-0 items-center gap-3 px-4 py-3 text-left text-xs uppercase tracking-[0.18em] transition-colors ${tab === n.id ? "bg-sidebar-accent text-gold" : "text-muted-foreground hover:text-ivory"}`}>
              <n.icon className="size-4" />{n.label}
            </button>
          ))}
        </nav>
        <div className="mt-6 flex gap-2 lg:mt-auto lg:flex-col">
          <Link to="/" className="flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-ivory"><ArrowLeft className="size-4" />Spletna stran</Link>
          <button type="button" onClick={signOut} className="flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-ivory"><LogOut className="size-4" />Odjava</button>
        </div>
      </aside>
      <main className="min-w-0 p-6 lg:p-12">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
          <div className="min-w-0">
            <p className="eyebrow">Dashboard</p>
            <h1 className="mt-3 truncate text-4xl text-ivory sm:text-5xl">{visible.find((t) => t.id === tab)?.label}</h1>
          </div>
          <span className="border border-gold/40 px-3 py-1.5 text-[0.6rem] uppercase tracking-[0.25em] text-gold">{isAdmin ? "Administrator" : "Brivec"}</span>
        </div>
        <div className="mt-10">
          {tab === "calendar" && <CalendarTab barbers={list} isAdmin={isAdmin} ownBarberId={staff.barberId} />}
          {tab === "schedule" && <ScheduleTab barbers={list} isAdmin={isAdmin} ownBarberId={staff.barberId} />}
          {tab === "team" && isAdmin && <TeamTab />}
          {tab === "services" && isAdmin && <ServicesTab />}
          {tab === "settings" && isAdmin && <SettingsTab />}
        </div>
      </main>
    </div>
  );
}
