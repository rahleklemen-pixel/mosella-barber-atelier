import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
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
  const navigate = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setNotice(null);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (error) { toast.error("Prijava ni uspela", { description: "Preverite e-pošto in geslo, ali potrdite e-poštni naslov." }); return; }
      navigate({ to: "/nadzorna-plosca" });
    } else {
      const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${window.location.origin}/prijava`, data: { full_name: name } } });
      setBusy(false);
      if (error) { toast.error("Registracija ni uspela", { description: error.message }); return; }
      setNotice("Preverite e-pošto in potrdite naslov. Dostop do nadzorne plošče vam nato dodeli administrator.");
    }
  };

  const input = "mt-3 w-full border-0 border-b border-input bg-transparent py-3 text-ivory outline-hidden focus:border-gold";
  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <img src={interior} alt="" width={1024} height={1280} className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-background via-background/30 to-background/10" />
        <p className="absolute bottom-16 left-12 max-w-sm font-serif text-4xl italic text-ivory">Behind every great cut, a great team.</p>
      </div>
      <div className="flex items-center justify-center px-6 pt-28 pb-16">
        <form className="w-full max-w-sm" onSubmit={onSubmit}>
          <p className="eyebrow">Studio Access</p>
          <h1 className="mt-5 text-5xl text-ivory">{mode === "in" ? "Prijava za ekipo" : "Nov račun ekipe"}</h1>
          <p className="mt-4 text-sm text-muted-foreground">Za brivce in administratorje. Stranke za rezervacijo ne potrebujejo računa.</p>
          {mode === "up" && (
            <label className="mt-12 block"><span className="eyebrow">Ime in priimek</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={input} /></label>
          )}
          <label className={`${mode === "up" ? "mt-8" : "mt-12"} block`}><span className="eyebrow">E-pošta</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={input} /></label>
          <label className="mt-8 block"><span className="eyebrow">Geslo</span>
            <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "in" ? "current-password" : "new-password"} className={input} /></label>
          {notice && <p className="mt-8 border border-gold/40 p-4 text-sm text-ivory">{notice}</p>}
          <button type="submit" disabled={busy} className="btn-gold mt-12 w-full">{busy ? "Počakajte…" : mode === "in" ? "Prijava" : "Ustvari račun"}</button>
          <div className="mt-8 flex justify-between text-[0.65rem] uppercase tracking-[0.2em] text-muted-foreground">
            <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setNotice(null); }} className="uppercase tracking-[0.2em] hover:text-gold">{mode === "in" ? "Nov član ekipe? Registracija" : "Že imate račun? Prijava"}</button>
            <Link to="/rezervacija" className="hover:text-ivory">Rezervacija</Link>
          </div>
        </form>
      </div>
    </main>
  );
}
