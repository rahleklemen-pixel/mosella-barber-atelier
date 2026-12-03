import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import interior from "@/assets/studio-interior.jpg";

export const Route = createFileRoute("/prijava")({
  head: () => ({
    meta: [
      { title: "Prijava za ekipo — MOSELLA STUDIO" },
      { name: "description", content: "Prijava za brivce in administratorje studia MOSELLA STUDIO." },
      { property: "og:title", content: "Prijava za ekipo — MOSELLA STUDIO" },
      { property: "og:description", content: "Prijava za brivce in administratorje." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <img src={interior} alt="" width={1024} height={1280} className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/30 to-background/10" />
        <p className="absolute bottom-16 left-12 max-w-sm font-serif text-4xl italic text-ivory">Behind every great cut, a great team.</p>
      </div>
      <div className="flex items-center justify-center px-6 pt-28 pb-16">
        <form className="w-full max-w-sm" onSubmit={(e) => { e.preventDefault(); toast("Prijava še ni omogočena", { description: "Pravo preverjanje identitete bo dodano v naslednji fazi." }); }}>
          <p className="eyebrow">Studio Access</p>
          <h1 className="mt-5 text-5xl text-ivory">Prijava za ekipo</h1>
          <p className="mt-4 text-sm text-muted-foreground">Za brivce in administratorje. Stranke za rezervacijo ne potrebujejo računa.</p>
          <label className="mt-12 block"><span className="eyebrow">E-pošta</span>
            <input type="email" required autoComplete="email" className="mt-3 w-full border-0 border-b border-input bg-transparent py-3 text-ivory outline-hidden focus:border-gold" /></label>
          <label className="mt-8 block"><span className="eyebrow">Geslo</span>
            <input type="password" required autoComplete="current-password" className="mt-3 w-full border-0 border-b border-input bg-transparent py-3 text-ivory outline-hidden focus:border-gold" /></label>
          <button type="submit" className="btn-gold mt-12 w-full">Prijava</button>
          <div className="mt-8 flex justify-between text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
            <Link to="/nadzorna-plosca" className="hover:text-gold">Ogled koncepta nadzorne plošče</Link>
            <Link to="/rezervacija" className="hover:text-ivory">Rezervacija</Link>
          </div>
        </form>
      </div>
    </main>
  );
}
