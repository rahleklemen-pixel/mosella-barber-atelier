import { createFileRoute } from "@tanstack/react-router";
import { PageIntro, AboutSection, CtaBand } from "@/components/site/sections";

export const Route = createFileRoute("/o-nas")({
  head: () => ({
    meta: [
      { title: "O nas — MOSELLA STUDIO" },
      { name: "description", content: "Zgodba in filozofija studia MOSELLA STUDIO." },
      { property: "og:title", content: "O nas — MOSELLA STUDIO" },
      { property: "og:description", content: "Zgodba in filozofija studia MOSELLA STUDIO." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ONasPage,
});

function ONasPage() {
  return (
    <main>
      <PageIntro eyebrow="About" title="O studiu." intro="Prostor za moške, ki cenijo natančnost, diskretnost in značaj." />
      <AboutSection />
      <CtaBand />
    </main>
  );
}
