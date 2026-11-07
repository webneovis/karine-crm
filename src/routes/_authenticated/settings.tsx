import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/PageHeader";
import { useProfile, useUpdateProfile } from "@/lib/api";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [
    { title: "Настройки — Lash CRM" },
    { name: "description", content: "Профиль мастера, валюта и тема интерфейса Lash CRM." },
    { property: "og:title", content: "Настройки — Lash CRM" },
    { property: "og:description", content: "Профиль мастера, валюта и тема интерфейса Lash CRM." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [currency, setCurrency] = useState("UAH");
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name ?? "");
    setPhone(profile.phone ?? "");
    setCurrency(profile.currency);
    setTheme(profile.theme === "dark" ? "dark" : "light");
  }, [profile]);

  return (
    <div className="animate-rise max-w-lg">
      <PageHeader title="Настройки" description="Профиль мастера" />
      <form
        className="surface space-y-4 rounded-xl p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await update.mutateAsync({
              full_name: fullName || null,
              phone: phone || null,
              currency,
              theme,
            });
            toast.success("Сохранено");
          } catch (err) {
            toast.error("Ошибка", { description: (err as Error).message });
          }
        }}
      >
        <div className="space-y-2"><Label>Имя</Label><Input value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
        <div className="space-y-2"><Label>Телефон</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <div className="space-y-2">
          <Label>Валюта</Label>
          <Select value={currency} onValueChange={setCurrency}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {["UAH", "USD", "EUR", "PLN", "KZT", "RUB"].map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Тема</Label>
          <Select value={theme} onValueChange={(v) => { setTheme(v); document.documentElement.classList.toggle("dark", v === "dark"); }}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="light">Светлая</SelectItem>
              <SelectItem value="dark">Тёмная</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={update.isPending}>Сохранить</Button>
      </form>
    </div>
  );
}
