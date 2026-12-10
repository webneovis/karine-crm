import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LogOut, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/PageHeader";
import { useSignOut } from "@/hooks/useSignOut";
import { useProfile, useUpdateProfile } from "@/lib/api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Профиль — Karine CRM" },
      { name: "description", content: "Профиль мастера, валюта и тема интерфейса Karine CRM." },
      { property: "og:title", content: "Профиль — Karine CRM" },
      { property: "og:description", content: "Профиль мастера, валюта и тема интерфейса Karine CRM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { data: profile } = useProfile();
  const update = useUpdateProfile();
  const signOut = useSignOut();
  const initializedRef = useRef(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [currency, setCurrency] = useState("UAH");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    if (!profile) return;
    setTheme(profile.theme === "dark" ? "dark" : "light");
    if (initializedRef.current) return;
    initializedRef.current = true;
    setFullName(profile.full_name ?? "");
    setPhone(profile.phone ?? "");
    setCurrency(profile.currency);
  }, [profile]);

  const handleThemeChange = async (nextTheme: "light" | "dark") => {
    if (nextTheme === theme || update.isPending) return;
    const prevTheme = theme;
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
    try {
      await update.mutateAsync({ theme: nextTheme });
      toast.success(nextTheme === "dark" ? "Включена тёмная тема" : "Включена светлая тема");
    } catch (err) {
      setTheme(prevTheme);
      document.documentElement.classList.toggle("dark", prevTheme === "dark");
      toast.error("Ошибка", { description: (err as Error).message });
    }
  };

  return (
    <div className="animate-rise max-w-lg space-y-6">
      <PageHeader
        title="Профиль"
        description="Профиль мастера"
        actions={
          <Button type="button" variant="outline" size="sm" onClick={signOut}>
            <LogOut className="mr-2 size-4" />
            Выйти
          </Button>
        }
      />
      <form
        className="surface space-y-4 rounded-xl p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await update.mutateAsync({
              full_name: fullName || null,
              phone: phone || null,
              currency,
            });
            toast.success("Сохранено");
          } catch (err) {
            toast.error("Ошибка", { description: (err as Error).message });
          }
        }}
      >
        <div className="space-y-2">
          <Label>Имя</Label>
          <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Телефон</Label>
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Валюта</Label>
          <Select value={currency} onValueChange={setCurrency}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["UAH", "USD", "EUR", "PLN", "KZT", "RUB"].map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="submit" disabled={update.isPending}>
          Сохранить
        </Button>
      </form>

      <section className="surface space-y-3 rounded-xl p-5" aria-labelledby="theme-settings-heading">
        <div>
          <h2 id="theme-settings-heading" className="text-base font-medium">
            Тема оформления
          </h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Выберите светлый или тёмный режим интерфейса
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3" role="group" aria-label="Тема оформления">
          {(
            [
              { value: "light", label: "Светлая", icon: Sun },
              { value: "dark", label: "Тёмная", icon: Moon },
            ] as const
          ).map((option) => {
            const active = theme === option.value;
            const Icon = option.icon;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                disabled={update.isPending}
                onClick={() => handleThemeChange(option.value)}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:bg-accent",
                )}
              >
                <Icon className="size-4" />
                {option.label}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
