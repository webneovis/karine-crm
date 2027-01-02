import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarX2, Instagram, Pencil, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ClientDialog } from "@/components/dialogs/ClientDialog";
import { ClientAvatar } from "@/components/ClientAvatar";
import { AppointmentStatusBadge } from "@/components/AppointmentStatusBadge";
import { useAppointments, useClients, useDeleteClient, useProfile } from "@/lib/api";
import { formatDate, formatDateShort, formatMoney, formatTime, initials } from "@/lib/format";
import { clientHistory, clientStats } from "@/lib/client-stats";
import { phoneContact, socialContact } from "@/lib/client-contacts";
import { LASH_LABELS } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/clients_/$clientId")({
  head: () => ({ meta: [
    { title: "Карточка клиента — Karine CRM" },
    { name: "description", content: "Подробная информация о клиенте и история записей." },
    { property: "og:title", content: "Карточка клиента — Karine CRM" },
    { property: "og:description", content: "Подробная информация о клиенте и история записей." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ClientPage,
});

/** Full-width, stacked on phones; icon and contact value stay on one line, centered. */
const CONTACT_BUTTON =
  "h-auto min-h-11 w-full justify-center gap-2 whitespace-normal px-4 py-2.5 text-center md:min-h-9 md:w-auto md:px-3 md:py-2";

function BackButton() {
  return (
    <Button
      asChild
      variant="outline"
      size="icon"
      className="mb-4 rounded-md text-muted-foreground transition-colors duration-200 motion-reduce:transition-none hover:text-foreground"
    >
      <Link to="/clients" aria-label="К списку клиентов" title="К списку клиентов"><ArrowLeft className="size-4" strokeWidth={1.5} /></Link>
    </Button>
  );
}

function ClientPage() {
  const { clientId } = Route.useParams();
  const { data: clients, isLoading } = useClients();
  const { data: appts = [] } = useAppointments();
  const { data: profile } = useProfile();
  const del = useDeleteClient();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);

  const client = clients?.find((c) => c.id === clientId);
  const stats = useMemo(() => clientStats(appts, clientId), [appts, clientId]);
  const history = useMemo(() => clientHistory(appts, clientId), [appts, clientId]);

  if (isLoading) return <p className="text-sm text-muted-foreground">Загрузка…</p>;
  if (!client) {
    return (
      <div className="animate-rise">
        <BackButton />
        <div className="surface rounded-xl p-8 text-center">
          <p className="font-medium">Клиент не найден</p>
          <p className="mt-1 text-sm text-muted-foreground">Возможно, он был удалён.</p>
          <Button asChild className="mt-4"><Link to="/clients">Вернуться к клиентам</Link></Button>
        </div>
      </div>
    );
  }

  const phone = phoneContact(client.phone);
  const instagram = socialContact(client.instagram, "instagram");
  const cur = profile?.currency;

  return (
    <div className="animate-rise">
      <BackButton />
      <section aria-label="Контакты клиента" className="mb-4 border-b border-border pb-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 md:gap-4">
        <div className="flex min-w-0 items-center gap-3 md:gap-4">
        <ClientAvatar photo={client.photo_url} name={initials(client.first_name, client.last_name)} className="size-16 shrink-0" inactive={!client.is_active} />
        <div className="min-w-0 flex-1">
          <h1 className={`truncate text-xl font-semibold ${client.is_active ? "" : "text-muted-foreground"}`} title={[client.first_name, client.last_name].filter(Boolean).join(" ")}>{client.first_name} {client.last_name}</h1>
        </div>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button variant="outline" size="icon" aria-label="Редактировать" onClick={() => setEditOpen(true)}><Pencil className="size-4" /></Button>
          <ConfirmDialog
            trigger={<Button variant="outline" size="icon" aria-label="Удалить" className="text-destructive hover:text-destructive"><Trash2 className="size-4" /></Button>}
            title="Удалить клиента?"
            description="Все записи клиента также будут удалены."
            destructive
            confirmLabel="Удалить"
            footerClassName="grid grid-cols-2 gap-3 sm:flex sm:gap-0"
            cancelClassName="mt-0"
            onConfirm={async () => {
              await del.mutateAsync(client.id);
              toast.success("Клиент удалён");
              navigate({ to: "/clients" });
            }}
          />
        </div>
        </div>
        {(phone || instagram) && (
          <div className="mt-4 flex flex-col gap-2 md:flex-row md:flex-wrap">
            {phone && (
              <Button asChild className={CONTACT_BUTTON} aria-label={`Позвонить ${phone.label}`}>
                <a href={phone.href}>
                  <Phone className="size-4 shrink-0" />
                  <span className="min-w-0 font-medium tabular-nums [overflow-wrap:anywhere]">{phone.label}</span>
                </a>
              </Button>
            )}
            {instagram && (
              <Button asChild className={CONTACT_BUTTON} aria-label={`Написать в Instagram ${instagram.label}`}>
                <a href={instagram.href} target="_blank" rel="noopener noreferrer">
                  <Instagram className="size-4 shrink-0" />
                  <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{instagram.label}</span>
                </a>
              </Button>
            )}
          </div>
        )}
      </section>

      <Tabs defaultValue="details">
        <TabsList className="mb-4 grid w-full grid-cols-2 sm:w-auto sm:inline-grid">
          <TabsTrigger value="details">Детали клиента</TabsTrigger>
          <TabsTrigger value="visits">История записей</TabsTrigger>
        </TabsList>

        <TabsContent value="details" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Записей" value={String(stats.visits)} />
            <Stat label="Потрачено" value={formatMoney(stats.spent, cur)} />
            <Stat label="Последняя запись" value={stats.last ? formatDate(stats.last) : "Записей пока нет"} />
          </div>
          {(client.birthday || client.lash_type || client.notes) && (
            <div className="surface space-y-3 rounded-xl p-4">
              {client.birthday && <Row label="Дата рождения" value={formatDate(client.birthday)} />}
              {client.lash_type && <Row label="Тип ресниц" value={LASH_LABELS[client.lash_type]} />}
              {client.notes && (
                <div>
                  <p className="text-xs text-muted-foreground">Заметки</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{client.notes}</p>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        <TabsContent value="visits">
          {history.length === 0 ? (
            <div className="surface flex flex-col items-center rounded-xl p-8 text-center text-muted-foreground">
              <CalendarX2 className="mb-2 size-8 opacity-60" />
              <p className="text-sm">История записей пока пуста</p>
            </div>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {history.map((a) => (
                <div key={a.id} className="surface rounded-xl p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{formatDateShort(a.starts_at)}, {formatTime(a.starts_at)}</p>
                    <AppointmentStatusBadge status={a.status} />
                  </div>
                  {a.services.length > 0 && (
                    <p className="mt-1 truncate text-xs text-muted-foreground">{a.services.map((s) => s.name).join(", ")}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <ClientDialog open={editOpen} onOpenChange={setEditOpen} client={client} />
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
