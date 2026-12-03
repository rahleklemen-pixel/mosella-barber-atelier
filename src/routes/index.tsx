import { createFileRoute, Link } from "@tanstack/react-router";
import hero from "@/assets/hero-barber.jpg";
import { ServicesSection, BarbersSection, AboutSection, ContactSection, CtaBand } from "@/components/site/sections";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MOSELLA STUDIO — Crafted for your style" },
      { name: "description", content: "Ekskluziven brivski studio: striženje, oblikovanje brade in tradicionalno britje. Rezervirajte termin brez registracije." },
      { property: "og:title", content: "MOSELLA STUDIO — Crafted for your style" },
      { property: "og:description", content: "Ekskluziven brivski studio: striženje, oblikovanje brade in tradicionalno britje. Rezervirajte termin brez registracije." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <main>
      <section className="relative flex min-h-svh items-end overflow-hidden">
        <img src={hero} alt="Brivec z britvijo oblikuje brado stranke" width={1920} height={1088} fetchPriority="high" className="animate-slowzoom absolute inset-0 size-full object-cover object-[65%_center]" />
        <div className="absolute inset-0 bg-linear-to-r from-background via-background/70 to-background/10" />
        <div className="absolute inset-0 bg-linear-to-t from-background via-transparent to-background/40" />
        <div className="relative mx-auto w-full max-w-7xl px-6 pb-20 pt-40 lg:px-10 lg:pb-28">
          <p className="eyebrow animate-rise">MOSELLA STUDIO — Est. [leto]</p>
          <h1 className="animate-rise mt-8 max-w-4xl text-[clamp(3.2rem,9vw,8.5rem)] leading-[0.92] text-ivory [animation-delay:150ms]">
            Crafted for<br /><em className="text-gold">your style.</em>
          </h1>
          <p className="animate-rise mt-8 max-w-md text-base leading-relaxed text-ivory/75 [animation-delay:300ms]">
            Zasebni brivski atelje, kjer se klasična obrt sreča s sodobno estetiko. Natančno striženje, oblikovanje brade in ritual britja — v miru in z namenom.
          </p>
          <div className="animate-rise mt-12 flex flex-col gap-4 sm:flex-row [animation-delay:450ms]">
            <Link to="/rezervacija" className="btn-gold">Book Appointment</Link>
            <Link to="/storitve" className="btn-line">Ogled storitev</Link>
          </div>
        </div>
        <div className="absolute bottom-8 right-10 hidden items-center gap-4 text-[0.6rem] uppercase tracking-[0.35em] text-ivory/50 lg:flex">
          <span className="h-px w-16 bg-gold/60" /> Scroll
        </div>
      </section>
      <ServicesSection />
      <BarbersSection />
      <AboutSection />
      <ContactSection />
      <CtaBand />
    </main>
  );
}
