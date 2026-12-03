import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";

const nav = [
  { to: "/storitve", label: "Storitve" },
  { to: "/ekipa", label: "Ekipa" },
  { to: "/o-nas", label: "O nas" },
  { to: "/kontakt", label: "Kontakt" },
] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${scrolled || open ? "border-b border-border bg-background/90 backdrop-blur-md" : "bg-transparent"}`}>
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6 lg:px-10">
        <Logo />
        <nav className="hidden items-center gap-10 md:flex">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className="text-[0.7rem] uppercase tracking-[0.25em] text-ivory/70 transition-colors hover:text-gold" activeProps={{ className: "!text-gold" }}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-4">
          <Link to="/prijava" className="hidden text-[0.7rem] uppercase tracking-[0.25em] text-muted-foreground hover:text-ivory lg:inline">Prijava</Link>
          <Link to="/rezervacija" className="btn-gold hidden !px-5 !py-3 sm:inline-flex">Book Appointment</Link>
          <button className="text-ivory md:hidden" onClick={() => setOpen(!open)} aria-label={open ? "Zapri meni" : "Odpri meni"}>
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col gap-6 border-t border-border px-6 py-8 md:hidden">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="font-serif text-3xl text-ivory">{n.label}</Link>
          ))}
          <Link to="/prijava" onClick={() => setOpen(false)} className="text-xs uppercase tracking-[0.25em] text-muted-foreground">Prijava za ekipo</Link>
          <Link to="/rezervacija" onClick={() => setOpen(false)} className="btn-gold mt-2">Book Appointment</Link>
        </nav>
      )}
    </header>
  );
}
