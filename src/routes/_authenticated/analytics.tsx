import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/PageHeader";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  const [period, setPeriod] = useState<string>("all");

  const years = useMemo(() => {
    const set = new Set<number>();
    for (const a of appts) {
      const y = new Date(a.starts_at).getFullYear();
      if (!Number.isNaN(y)) set.add(y);
    }
    return [...set].sort((a, b) => b - a);
  }, [appts]);

  const activePeriod = period === "all" || years.includes(Number(period)) ? period : "all";

  const data = useMemo(() => {
    const isAll = activePeriod === "all";
    const selectedYear = isAll ? null : Number(activePeriod);
    const filtered = isAll
      ? appts
      : appts.filter((a) => new Date(a.starts_at).getFullYear() === selectedYear);

    const bars = isAll
      ? [...years].reverse().map((y) => ({
          key: String(y),
          label: String(y),
          income: 0,
          count: 0,
        }))
      : Array.from({ length: 12 }, (_, month) => {
          const d = new Date(selectedYear!, month, 1);
          return {
            key: `${selectedYear}-${month}`,
            label: d.toLocaleDateString("ru-RU", { month: "short" }),
            income: 0,
            count: 0,
          };
        });

    const services = new Map<string, { count: number; income: number }>();
    let cancelled = 0;
    let completedCount = 0;
    let total = 0;

    for (const a of filtered) {
      if (isCancellation(a.status)) {
        cancelled++;
        continue;
      }
      if (a.status !== "completed") continue;
      completedCount++;
      const price = Number(a.total_price);
      total += price;

      const d = new Date(a.starts_at);
      const barKey = isAll ? String(d.getFullYear()) : `${d.getFullYear()}-${d.getMonth()}`;
      const bar = bars.find((x) => x.key === barKey);
      if (bar) {
        bar.income += price;
        bar.count++;
      }

      for (const s of a.services) {
        const v = services.get(s.name) ?? { count: 0, income: 0 };
        v.count++;
        v.income += Number(s.price);
        services.set(s.name, v);
      }
    }

    return {
      isAll,
      bars,
      top: [...services.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 6),
      total,
      avg: completedCount ? total / completedCount : 0,
      cancelled,
      completed: completedCount,
    };
  }, [appts, activePeriod, years]);

  const max = Math.max(1, ...data.bars.map((b) => b.income));

  return (
    <div className="animate-rise">
      <PageHeader
        title="Аналитика"
        description="Доход и популярность услуг"
        actions={
          <Select value={activePeriod} onValueChange={setPeriod}>
            <SelectTrigger className="w-44" aria-label="Период аналитики">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">За весь период</SelectItem>
              {years.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y} год
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />
      <div className="grid gap-4 sm:grid-cols-4">
        <Card label="Общий доход" value={formatMoney(data.total, cur)} />
        <Card label="Средний чек" value={formatMoney(data.avg, cur)} />
        <Card label="Завершено" value={String(data.completed)} />
        <Card label="Отмены" value={String(data.cancelled)} />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="surface min-w-0 rounded-xl p-5">
          <h2 className="mb-4 font-semibold">{data.isAll ? "Доход по годам" : "Доход по месяцам"}</h2>
          {data.bars.length === 0 ? (
            <p className="text-sm text-muted-foreground">Пока нет данных</p>
          ) : (
            <div className="overflow-x-auto pb-1 scroll-slim">
              <div className={`flex h-52 items-end gap-2 ${data.isAll ? "" : "min-w-[520px] sm:min-w-0"}`}>
                {data.bars.map((b) => (
                  <div
                    key={b.key}
                    className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                    title={`${b.label}: ${formatMoney(b.income, cur)}`}
                  >
                    <span className="text-[10px] tabular-nums text-muted-foreground">
                      {b.income > 0 ? Math.round(b.income) : ""}
                    </span>
                    <div className="flex w-full flex-1 items-end">
                      <div
                        className="w-full rounded-t-md bg-primary transition-all"
                        style={{ height: `${(b.income / max) * 100}%`, minHeight: b.income > 0 ? 4 : 2 }}
                      />
                    </div>
                    <span className="text-[11px] capitalize text-muted-foreground">{b.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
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
