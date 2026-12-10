import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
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

  const data = useMemo(() => {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
      return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString("ru-RU", { month: "short" }), income: 0, count: 0 };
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
  }, [appts]);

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
        <section className="surface rounded-xl p-5">
          <h2 className="mb-4 font-semibold">Доход по месяцам</h2>
          <div className="flex h-48 items-end gap-3">
            {data.months.map((m) => (
              <div key={m.key} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[10px] text-muted-foreground">{m.income ? Math.round(m.income) : ""}</span>
                <div className="w-full rounded-t-md bg-primary" style={{ height: `${(m.income / max) * 100}%`, minHeight: 2 }} />
                <span className="text-xs capitalize text-muted-foreground">{m.label}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="surface rounded-xl p-5">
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
