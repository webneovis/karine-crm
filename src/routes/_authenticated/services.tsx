import { useState, type CSSProperties } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Plus, RotateCcw, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CategoryDialog } from "@/components/dialogs/CategoryDialog";
import { PageHeader } from "@/components/PageHeader";
import { ServiceDialog } from "@/components/dialogs/ServiceDialog";
import { useCategories, useProfile, useServiceMutation, useServices } from "@/lib/api";
import { formatDuration, formatMoney } from "@/lib/format";
import type { Service } from "@/lib/types";
import { cn } from "@/lib/utils";
import { resolveCategoryFilter } from "@/lib/service-catalog";

export const Route = createFileRoute("/_authenticated/services")({
  head: () => ({ meta: [
    { title: "Услуги — Karine CRM" },
    { name: "description", content: "Каталог услуг лешмейкера и бровиста: стоимость и длительность." },
    { property: "og:title", content: "Услуги — Karine CRM" },
    { property: "og:description", content: "Каталог услуг лешмейкера и бровиста: стоимость и длительность." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ServicesPage,
});

function ServicesPage() {
  const { data: services = [] } = useServices();
  const { data: categories = [] } = useCategories();
  const { data: profile } = useProfile();
  const mut = useServiceMutation();
  const [open, setOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const activeFilter = resolveCategoryFilter(categories, filter);

  const catColor = (s: Service) => categories.find((c) => c.id === s.category_id)?.color ?? s.color;
  const active = services.filter((s) => !s.is_archived);
  const groups = [
    ...categories.map((c) => ({ id: c.id, name: c.name })),
    { id: null as string | null, name: "Без категории" },
  ];

  return (
    <div className="animate-rise">
      <PageHeader
        title="Услуги"
        description="Каталог услуг, цены и длительность"
        actions={<div className="flex flex-wrap gap-2"><Button variant="outline" onClick={() => setCatOpen(true)}><Plus className="mr-1 size-4" />Категория</Button><Button onClick={() => setOpen(true)}><Plus className="mr-1 size-4" />Услуга</Button></div>}
      />
      <ToggleGroup type="single" value={activeFilter} onValueChange={(v) => { if (v) setFilter(v); }} className="mb-6 flex flex-wrap justify-start gap-2" aria-label="Категория">
        <ToggleGroupItem value="all">Все категории</ToggleGroupItem>
        {categories.map((c) => <ToggleGroupItem key={c.id} value={c.id}>{c.name}</ToggleGroupItem>)}
      </ToggleGroup>
      <div className="space-y-6">
        {groups.filter((g) => activeFilter === "all" || g.id === activeFilter).map((g) => {
          const list = active.filter((s) => s.category_id === g.id);
          if (!list.length && g.id === null) return null;
          return (
            <section key={g.id ?? "none"}>
              <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{g.name}</h2>
              {list.length === 0 ? (
                <p className="py-12 text-center text-muted-foreground">В этой категории пока нет услуг</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((s) => (
                    <Link
                      key={s.id}
                      to="/services/$serviceId"
                      params={{ serviceId: s.id }}
                      aria-label={s.name}
                      className={cn(
                        "surface flex min-w-0 items-center gap-3 rounded-xl p-4 transition-colors hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        !s.is_active && "border-dashed border-muted-foreground/30",
                      )}
                    >
                      <span
                        className={cn("size-3 shrink-0 rounded-full", s.is_active ? "catalog-color-fill" : "catalog-color-outline border-2 opacity-60")}
                        style={{ "--catalog-color": catColor(s) } as CSSProperties}
                      />
                      <div className="min-w-0 flex-1">
                        <p className={cn("truncate text-base font-semibold", !s.is_active && "text-muted-foreground")}>{s.name}</p>
                        <p className={cn("mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground", !s.is_active && "opacity-80")}>
                          <span className="inline-flex items-center gap-1"><Clock className="size-3" />{formatDuration(s.duration_min)}</span>
                          <span className="inline-flex items-center gap-1 tabular-nums"><Wallet className="size-3" />{formatMoney(Number(s.price), profile?.currency)}</span>
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
      {services.some((s) => s.is_archived) && <section className="mt-6">
        <h2 className="mb-3 font-semibold">Архивные услуги</h2>
        <ul className="divide-y divide-border text-sm">
          {services.filter((s) => s.is_archived).map((s) => <li key={s.id} className="flex items-center justify-between gap-3 py-2">
            <Link to="/services/$serviceId" params={{ serviceId: s.id }} className="min-w-0 break-words hover:underline">{s.name}</Link>
            <Button variant="ghost" size="sm" onClick={async () => { await mut.mutateAsync({ id: s.id, action: "restore" }); toast.success("Услуга восстановлена"); }}><RotateCcw className="size-4" />Вернуть</Button>
          </li>)}
        </ul>
      </section>}
      <CategoryDialog open={catOpen} onOpenChange={setCatOpen} />
      <ServiceDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
