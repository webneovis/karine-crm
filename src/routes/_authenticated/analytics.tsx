import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/PageHeader";
import { useAppointments, useProfile } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { isCancellation } from "@/lib/appointment-status";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({ meta: [
    { title: "Аналитика — Karine CRM" },
    { name: "description", content: "Доход, выполненные записи и популярные услуги мастера." },
    { property: "og:title", content: "Аналитика — Karine CRM" },
    { property: "og:description", content: "Доход, выполненные записи и популярные услуги мастера." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const { data: appts = [] } = useAppointments();
  const { data: profile } = useProfile();
  const cur = profile?.currency ?? "UAH";
  const [year, setYear] = useState(() => new Date().getFullYear());

  const data = useMemo(() => {
    const months = Array.from({ length: 12 }, (_, month) => {
      const d = new Date(year, month, 1);
      return {
        key: `${year}-${month}`,
        label: d.toLocaleDateString("ru-RU", { month: "short" }),
        income: 0,
        count: 0,
      };
    });
    const services = new Map<string, { count: number; income: number }>();
    let cancelled = 0;
    for (const a of appts) {
      if (isCancellation(a.status)) { cancelled++; continue; }
      if (a.status !== "completed") continue;
      const d = new Date(a.starts_at);
      const m = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (m) { m.income += Number(a.total_price); m.count++; }
      for (const s of a.services) {
        const v = services.get(s.name) ?? { count: 0, income: 0 };
        v.count++; v.income += Number(s.price);
        services.set(s.name, v);
      }
    }
    const completed = appts.filter((a) => a.status === "completed");
    const total = completed.reduce((s, a) => s + Number(a.total_price), 0);
    return {
      months,
      top: [...services.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 6),
      total,
      avg: completed.length ? total / completed.length : 0,
      cancelled,
      completed: completed.length,
    };
  }, [appts, year]);

  const max = Math.max(1, ...data.months.map((m) => m.income));

  return (
    <div className="animate-rise">
      <PageHeader title="Аналитика" description="Доход и популярность услуг" />
      <div className="grid gap-4 sm:grid-cols-4">
        <Card label="Общий доход" value={formatMoney(data.total, cur)} />
        <Card label="Средний чек" value={formatMoney(data.avg, cur)} />
        <Card label="Завершено" value={String(data.completed)} />
        <Card label="Отмены" value={String(data.cancelled)} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="surface min-w-0 rounded-xl p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-semibold">Доход по месяцам</h2>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                aria-label="Предыдущий год"
                onClick={() => setYear((y) => y - 1)}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <span className="min-w-12 text-center text-sm font-semibold tabular-nums">{year}</span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="size-8"
                aria-label="Следующий год"
                onClick={() => setYear((y) => y + 1)}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
          <div className="overflow-x-auto pb-1 scroll-slim">
            <div className="flex h-52 min-w-[520px] items-end gap-2 sm:min-w-0">
              {data.months.map((m) => (
                <div
                  key={m.key}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                  title={`${m.label} ${year}: ${formatMoney(m.income, cur)}`}
                >
                  <span className="text-[10px] tabular-nums text-muted-foreground">
                    {m.income > 0 ? Math.round(m.income) : ""}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-t-md bg-primary transition-all"
                      style={{ height: `${(m.income / max) * 100}%`, minHeight: m.income > 0 ? 4 : 2 }}
                    />
                  </div>
                  <span className="text-[11px] capitalize text-muted-foreground">{m.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="surface min-w-0 rounded-xl p-5">
          <h2 className="mb-4 font-semibold">Популярные услуги</h2>
          {data.top.length === 0 ? <p className="text-sm text-muted-foreground">Пока нет данных</p> : (
            <ul className="space-y-2 text-sm">
              {data.top.map(([name, v]) => (
                <li key={name} className="flex justify-between gap-2">
                  <span className="truncate">{name}</span>
                  <span className="text-muted-foreground">{v.count} · {formatMoney(v.income, cur)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="surface rounded-xl p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-xl font-semibold">{value}</p>
    </div>
  );
}
