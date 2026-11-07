import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Archive, Pencil, Plus, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/PageHeader";
import { ServiceDialog } from "@/components/dialogs/ServiceDialog";
import { useCategories, useProfile, useSaveCategory, useServiceMutation, useServices } from "@/lib/api";
import { formatDuration, formatMoney } from "@/lib/format";
import type { Service } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/services")({
  head: () => ({ meta: [
    { title: "Услуги — Lash CRM" },
    { name: "description", content: "Каталог услуг лешмейкера и бровиста: стоимость и длительность." },
    { property: "og:title", content: "Услуги — Lash CRM" },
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
  const saveCat = useSaveCategory();
  const mut = useServiceMutation();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [catName, setCatName] = useState("");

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
        actions={<Button onClick={() => { setEditing(null); setOpen(true); }}><Plus className="mr-1 size-4" />Услуга</Button>}
      />
      <form
        className="mb-6 flex max-w-md gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!catName.trim()) return;
          await saveCat.mutateAsync({ name: catName.trim() });
          setCatName("");
          toast.success("Категория добавлена");
        }}
      >
        <Input placeholder="Новая категория" value={catName} onChange={(e) => setCatName(e.target.value)} />
        <Button type="submit" variant="outline">Добавить</Button>
      </form>
      <div className="space-y-6">
        {groups.map((g) => {
          const list = active.filter((s) => s.category_id === g.id);
          if (!list.length && g.id === null) return null;
          return (
            <section key={g.id ?? "none"}>
              <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{g.name}</h2>
              {list.length === 0 ? (
                <p className="text-sm text-muted-foreground">Нет услуг</p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((s) => (
                    <div key={s.id} className="surface flex items-center gap-3 rounded-xl p-4">
                      <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{s.name}{!s.is_active && <span className="ml-2 text-xs text-muted-foreground">(скрыта)</span>}</p>
                        <p className="text-xs text-muted-foreground">{formatDuration(s.duration_min)} · {formatMoney(Number(s.price), profile?.currency)}</p>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => { setEditing(s); setOpen(true); }}><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={async () => { await mut.mutateAsync({ id: s.id, action: "archive" }); toast.success("Услуга в архиве"); }}><Archive className="size-4" /></Button>
                    </div>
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
            <span className="min-w-0 break-words">{s.name}</span>
            <Button variant="ghost" size="sm" onClick={async () => { await mut.mutateAsync({ id: s.id, action: "restore" }); toast.success("Услуга восстановлена"); }}><RotateCcw className="size-4" />Вернуть</Button>
          </li>)}
        </ul>
      </section>}
      <ServiceDialog open={open} onOpenChange={setOpen} service={editing} />
    </div>
  );
}
