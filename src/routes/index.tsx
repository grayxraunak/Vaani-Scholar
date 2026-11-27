import { createFileRoute } from "@tanstack/react-router";
import { VivaApp } from "@/components/VivaApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Vaani Scholar — voice viva tutor" },
      { name: "description", content: "Practise engineering oral vivas by voice in English, Hindi or Hinglish with adaptive questions and honest feedback." },
      { property: "og:title", content: "Vaani Scholar — voice viva tutor" },
      { property: "og:description", content: "Voice-first mock vivas for Python, Data Structures and AI/ML." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VivaApp,
});
