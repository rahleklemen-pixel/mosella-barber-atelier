import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, BarbersSection, CtaBand } from "@/components/site/sections";

export const Route = createFileRoute("/ekipa")({
  head: () => ({
    meta: [
      { title: "Ekipa — MOSELLA STUDIO" },
      { name: "description", content: "Spoznajte brivce studia MOSELLA STUDIO in rezervirajte termin pri izbranem mojstru." },
      { property: "og:title", content: "Ekipa — MOSELLA STUDIO" },
      { property: "og:description", content: "Spoznajte brivce studia MOSELLA STUDIO in rezervirajte termin pri izbranem mojstru." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EkipaPage,
});

function EkipaPage() {
  return (
    <main>
      <PageIntro eyebrow="Meet Our Barbers" title="Naša ekipa." intro="Vsak brivec prinaša svoj podpis. Izberite svojega ali prepustite izbiro nam." />
      <BarbersSection />
      <CtaBand />
    </main>
  );
}
