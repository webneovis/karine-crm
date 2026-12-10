import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/PageHeader";
import { ClientDialog } from "@/components/dialogs/ClientDialog";
import { ClientAvatar } from "@/components/ClientAvatar";
import { useClients } from "@/lib/api";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/clients")({
  validateSearch: (search: Record<string, unknown>): { q?: string } =>
    typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {},
  head: () => ({ meta: [
    { title: "Клиенты — Karine CRM" },
    { name: "description", content: "Клиенты мастера, контактные данные и история записей." },
    { property: "og:title", content: "Клиенты — Karine CRM" },
    { property: "og:description", content: "Клиенты мастера, контактные данные и история записей." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ClientsPage,
});

export function clientNick(c: { instagram: string | null }) {
  const n = c.instagram;
  return n ? `@${n.replace(/^@/, "")}` : null;
}

function ClientsPage() {
  const { data: clients = [] } = useClients();
  const { q = "" } = Route.useSearch();
  const navigate = useNavigate({ from: "/clients" });
  const [open, setOpen] = useState(false);

  const filtered = clients.filter((c) =>
    `${c.first_name} ${c.last_name ?? ""} ${c.phone} ${c.instagram ?? ""}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div className="animate-rise">
      <PageHeader
        title="Клиенты"
        description={`Всего: ${clients.length}`}
        actions={<Button onClick={() => setOpen(true)}><Plus className="mr-1 size-4" />Клиент</Button>}
      />
      <Input
        placeholder="Поиск по имени, телефону, никнейму"
        value={q}
        onChange={(e) => navigate({ search: e.target.value ? { q: e.target.value } : {}, replace: true })}
        className="mb-4 max-w-sm"
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((c) => {
          const nick = clientNick(c);
          const inactive = !c.is_active;
          return (
            <Link
              key={c.id}
              to="/clients/$clientId"
              params={{ clientId: c.id }}
              className={cn("surface flex items-center gap-3 rounded-xl p-4 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", inactive && "border-dashed border-muted-foreground/30")}
            >
              <ClientAvatar photo={c.photo_url} name={initials(c.first_name, c.last_name)} className="size-12" inactive={inactive} />
              <div className="min-w-0 flex-1">
                <p className={cn("truncate text-base font-semibold", inactive && "text-muted-foreground")}>{c.first_name} {c.last_name}</p>
                {(nick || c.phone) && (
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    {c.phone && <span className="truncate tabular-nums">{c.phone}</span>}
                    {nick && <span className="truncate">{nick}</span>}
                  </p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
      {filtered.length === 0 && <p className="text-sm text-muted-foreground">Клиенты не найдены</p>}
      <ClientDialog open={open} onOpenChange={setOpen} client={null} />
    </div>
  );
}
