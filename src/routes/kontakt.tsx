import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, ContactSection, CtaBand } from "@/components/site/sections";

export const Route = createFileRoute("/kontakt")({
  head: () => ({
    meta: [
      { title: "Kontakt — MOSELLA STUDIO" },
      { name: "description", content: "Lokacija, delovni čas in kontaktni podatki studia MOSELLA STUDIO." },
      { property: "og:title", content: "Kontakt — MOSELLA STUDIO" },
      { property: "og:description", content: "Lokacija, delovni čas in kontaktni podatki studia MOSELLA STUDIO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: KontaktPage,
});

function KontaktPage() {
  return (
    <main>
      <PageIntro eyebrow="Kontakt" title="Pridite naokoli." intro="Lokacija, delovni čas in kontakt." />
      <ContactSection />
      <CtaBand />
    </main>
  );
}
