import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useAppointments, useClients, useReminders, useServices } from "@/lib/api";
import { formatDate, formatMoney, formatTime } from "@/lib/format";
import { Button } from "@/components/ui/button";

export function GlobalSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const navigate = useNavigate();
  const { data: clients = [] } = useClients();
  const { data: services = [] } = useServices();
  const { data: appointments = [] } = useAppointments();
  const { data: reminders = [] } = useReminders();

  const upcoming = useMemo(() => appointments.slice(0, 200), [appointments]);

  const go = (to: string) => {
    onOpenChange(false);
    navigate({ to });
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Поиск клиентов, услуг, записей, напоминаний…" />
      <CommandList className="scroll-slim">
        <CommandEmpty>Ничего не найдено</CommandEmpty>
        <CommandGroup heading="Клиенты">
          {clients.map((c) => (
            <CommandItem
              key={c.id}
              value={`${c.first_name} ${c.last_name ?? ""} ${c.phone}`}
              onSelect={() => go(`/clients/${c.id}`)}
            >
              {c.first_name} {c.last_name ?? ""}
              <span className="ml-auto text-xs text-muted-foreground">{c.phone}</span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Услуги">
          {services.map((s) => (
            <CommandItem key={s.id} value={s.name} onSelect={() => go("/services")}>
              {s.name}
              <span className="ml-auto text-xs text-muted-foreground">
                {formatMoney(Number(s.price))}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Записи">
          {upcoming.map((a) => (
            <CommandItem
              key={a.id}
              value={`${a.client?.first_name ?? ""} ${a.client?.last_name ?? ""} ${formatDate(a.starts_at)} ${a.services.map((s) => s.name).join(" ")}`}
              onSelect={() => go("/calendar")}
            >
              {a.client?.first_name} {a.client?.last_name ?? ""}
              <span className="ml-auto text-xs text-muted-foreground">
                {formatDate(a.starts_at)}, {formatTime(a.starts_at)}
              </span>
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Напоминания">
          {reminders.map((r) => (
            <CommandItem key={r.id} value={`${r.title} ${r.description ?? ""}`} onSelect={() => go("/calendar")}>
              {r.title}
              <span className="ml-auto text-xs text-muted-foreground">{r.day}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

export function SearchTrigger({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="outline"
      onClick={onClick}
      className="h-9 w-full justify-start gap-2 rounded-full bg-card px-3 text-muted-foreground sm:w-64"
    >
      <Search className="size-4" />
      <span className="text-sm">Поиск…</span>
      <kbd className="ml-auto hidden rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] sm:inline">
        Ctrl K
      </kbd>
    </Button>
  );
}

export function useGlobalSearchState() {
  return useState(false);
}
