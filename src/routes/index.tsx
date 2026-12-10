import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Karine CRM — записи и клиенты лешмейкера" },
      { name: "description", content: "CRM для лешмейкера и бровиста: записи, клиенты, график, аналитика." },
      { property: "og:title", content: "Karine CRM — записи и клиенты лешмейкера" },
      { property: "og:description", content: "Записи без пересечений, база клиентов, календарь и аналитика дохода." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
});
