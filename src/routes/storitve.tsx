import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, ServicesSection, CtaBand } from "@/components/site/sections";

export const Route = createFileRoute("/storitve")({
  head: () => ({
    meta: [
      { title: "Storitve — MOSELLA STUDIO" },
      { name: "description", content: "Cenik storitev: striženje, fade, oblikovanje brade in tradicionalno britje." },
      { property: "og:title", content: "Storitve — MOSELLA STUDIO" },
      { property: "og:description", content: "Cenik storitev: striženje, fade, oblikovanje brade in tradicionalno britje." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StoritvePage,
});

function StoritvePage() {
  return (
    <main>
      <PageIntro eyebrow="Storitve" title="Cenik in rituali." intro="Izberite storitev, ki ustreza vašemu slogu. Vse cene so začasni primeri." />
      <ServicesSection />
      <CtaBand />
    </main>
  );
}
