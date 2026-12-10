import { useMemo, useState, type CSSProperties } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarX2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ServiceDialog } from "@/components/dialogs/ServiceDialog";
import { AppointmentStatusBadge } from "@/components/AppointmentStatusBadge";
import {
  useAppointments,
  useCategories,
  useProfile,
  useServiceMutation,
  useServices,
} from "@/lib/api";
import { formatDate, formatDateShort, formatDuration, formatMoney, formatTime } from "@/lib/format";
import { serviceAppointments, serviceStats } from "@/lib/service-stats";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/services_/$serviceId")({
  head: () => ({
    meta: [
      { title: "Карточка услуги — Karine CRM" },
      { name: "description", content: "Подробная информация об услуге и история записей." },
      { property: "og:title", content: "Карточка услуги — Karine CRM" },
      { property: "og:description", content: "Подробная информация об услуге и история записей." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ServicePage,
});

function BackButton() {
  return (
    <Button
      asChild
      variant="outline"
      size="icon"
      className="mb-4 rounded-md text-muted-foreground transition-colors duration-200 motion-reduce:transition-none hover:text-foreground"
    >
      <Link to="/services" aria-label="К списку услуг" title="К списку услуг">
        <ArrowLeft className="size-4" strokeWidth={1.5} />
      </Link>
    </Button>
  );
}

function ServicePage() {
  const { serviceId } = Route.useParams();
  const { data: services, isLoading } = useServices();
  const { data: categories = [] } = useCategories();
  const { data: appts = [] } = useAppointments();
  const { data: profile } = useProfile();
  const mut = useServiceMutation();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);

  const service = services?.find((s) => s.id === serviceId);
  const stats = useMemo(() => serviceStats(appts, serviceId), [appts, serviceId]);
  const history = useMemo(() => serviceAppointments(appts, serviceId), [appts, serviceId]);

  if (isLoading) return <p className="text-sm text-muted-foreground">Загрузка…</p>;
  if (!service) {
    return (
      <div className="animate-rise">
        <BackButton />
        <div className="surface rounded-xl p-8 text-center">
          <p className="font-medium">Услуга не найдена</p>
          <p className="mt-1 text-sm text-muted-foreground">Возможно, она была удалена.</p>
          <Button asChild className="mt-4">
            <Link to="/services">Вернуться к услугам</Link>
          </Button>
        </div>
      </div>
    );
  }

  const category = categories.find((c) => c.id === service.category_id);
  const categoryName = category?.name ?? "Без категории";
  const catColor = category?.color ?? service.color;
  const cur = profile?.currency;
  const statusLabel = service.is_archived ? "В архиве" : service.is_active ? "Активна" : "Неактивна";

  return (
    <div className="animate-rise">
      <BackButton />
      <section aria-label="Услуга" className="mb-4 border-b border-border pb-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:gap-4">
          <div className="flex min-w-0 items-center gap-3 md:gap-4">
            <span
              className={cn(
                "size-12 shrink-0 rounded-full",
                service.is_active ? "catalog-color-fill" : "catalog-color-outline border-2 opacity-60",
              )}
              style={{ "--catalog-color": catColor } as CSSProperties}
            />
            <div className="min-w-0 flex-1">
              <h1
                className={cn("truncate text-xl font-semibold", !service.is_active && "text-muted-foreground")}
                title={service.name}
              >
                {service.name}
              </h1>
              <p className="mt-0.5 truncate text-sm text-muted-foreground">
                {categoryName}
                {(!service.is_active || service.is_archived) && ` · ${statusLabel}`}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-1">
            <Button
              variant="outline"
              size="icon"
              aria-label="Редактировать"
              onClick={() => setEditOpen(true)}
            >
              <Pencil className="size-4" />
            </Button>
            <ConfirmDialog
              trigger={
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Удалить"
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </Button>
              }
              title="Удалить услугу?"
              description="Услуга будет удалена из каталога. Прошлые записи сохранят её название и цену."
              destructive
              confirmLabel="Удалить"
              onConfirm={async () => {
                try {
                  await mut.mutateAsync({ id: service.id, action: "delete" });
                  toast.success("Услуга удалена");
                  navigate({ to: "/services" });
                } catch (err) {
                  toast.error("Не удалось удалить", { description: (err as Error).message });
                }
              }}
            />
          </div>
        </div>
      </section>

      <Tabs defaultValue="details">
        <TabsList className="mb-4 grid w-full grid-cols-2 sm:inline-grid sm:w-auto">
          <TabsTrigger value="details">Детали услуги</TabsTrigger>
          <TabsTrigger value="appointments">Детали записей</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Стоимость" value={formatMoney(Number(service.price), cur)} />
            <Stat label="Длительность" value={formatDuration(service.duration_min)} />
            <Stat label="Выполнено записей" value={String(stats.completedCount)} />
          </div>
          <div className="surface space-y-3 rounded-xl p-4">
            <Row label="Категория" value={categoryName} />
            <Row label="Статус" value={statusLabel} />
            <Row label="Предстоящих записей" value={String(stats.plannedCount)} />
            <Row label="Доход по услуге" value={formatMoney(stats.revenue, cur)} />
            <Row
              label="Последняя запись"
              value={stats.last ? formatDate(stats.last) : "Записей пока нет"}
            />
            {service.description && (
              <div>
                <p className="text-xs text-muted-foreground">Описание</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{service.description}</p>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="appointments">
          {history.length === 0 ? (
            <div className="surface flex flex-col items-center rounded-xl p-8 text-center text-muted-foreground">
              <CalendarX2 className="mb-2 size-8 opacity-60" />
              <p className="text-sm">Записей с этой услугой пока нет</p>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {history.map((a) => {
                const clientName = a.client
                  ? [a.client.first_name, a.client.last_name].filter(Boolean).join(" ")
                  : "Клиент удалён";
                const item = a.services.find((s) => s.service_id === serviceId);
                return (
                  <div key={a.id} className="surface rounded-xl p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium">
                        {formatDateShort(a.starts_at)}, {formatTime(a.starts_at)}
                      </p>
                      <AppointmentStatusBadge status={a.status} />
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      {a.client ? (
                        <Link
                          to="/clients/$clientId"
                          params={{ clientId: a.client.id }}
                          className="truncate hover:text-foreground hover:underline"
                        >
                          {clientName}
                        </Link>
                      ) : (
                        <span className="truncate">{clientName}</span>
                      )}
                      {item && (
                        <span className="shrink-0 tabular-nums">
                          {formatDuration(item.duration_min)} · {formatMoney(Number(item.price), cur)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <ServiceDialog open={editOpen} onOpenChange={setEditOpen} service={service} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface rounded-xl p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
