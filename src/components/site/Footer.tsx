import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";
import { useSiteContent } from "@/hooks/use-site-content";

export function Footer() {
  const { contact: studio } = useSiteContent();
  return (
    <footer className="border-t border-border bg-charcoal/40">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-20 md:grid-cols-4 lg:px-10">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-6 max-w-sm font-serif text-2xl italic text-ivory/80">Crafted for your style.</p>
        </div>
        <div>
          <p className="eyebrow">Studio</p>
          <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
            <li><Link to="/storitve" className="hover:text-ivory">Storitve</Link></li>
            <li><Link to="/ekipa" className="hover:text-ivory">Ekipa</Link></li>
            <li><Link to="/o-nas" className="hover:text-ivory">O nas</Link></li>
            <li><Link to="/rezervacija" className="hover:text-ivory">Rezervacija</Link></li>
            <li><Link to="/prijava" className="hover:text-ivory">Prijava za ekipo</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow">Kontakt</p>
          <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
            <li>{studio.address}</li>
            <li>{studio.city}</li>
            <li>{studio.phone}</li>
            <li>{studio.email}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-6 text-[0.65rem] uppercase tracking-[0.25em] text-muted-foreground sm:flex-row sm:justify-between lg:px-10">
          <span>© {new Date().getFullYear()} MOSELLA STUDIO</span>
          <span>Vse pravice pridržane</span>
        </div>
      </div>
    </footer>
  );
}
