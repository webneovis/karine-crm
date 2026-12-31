import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Briefcase, LogOut, Save, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/PageHeader";
import { useSignOut } from "@/hooks/useSignOut";
import { useSession } from "@/hooks/useSession";
import { useProfile, useUpdateProfile } from "@/lib/api";
import { getDefaultWorkHours, setDefaultWorkHours, workHoursError } from "@/lib/calendar";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "Профиль — Karine CRM" },
      { name: "description", content: "Профиль мастера и рабочие настройки Karine CRM." },
      { property: "og:title", content: "Профиль — Karine CRM" },
      { property: "og:description", content: "Профиль мастера и рабочие настройки Karine CRM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { data: profile } = useProfile();
  const { user } = useSession();
  const update = useUpdateProfile();
  const signOut = useSignOut();
  const initializedRef = useRef(false);

  const [fullName, setFullName] = useState("");
  const [currency, setCurrency] = useState("UAH");
  const [workStart, setWorkStart] = useState(() => getDefaultWorkHours().start);
  const [workEnd, setWorkEnd] = useState(() => getDefaultWorkHours().end);

  useEffect(() => {
    if (!profile) return;
    if (initializedRef.current) return;
    initializedRef.current = true;
    const metaName = (user?.user_metadata?.["full_name"] as string | undefined)?.trim() ?? "";
    setFullName(profile.full_name ?? metaName);
    setCurrency(profile.currency);
  }, [profile, user]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const hoursErr = workHoursError(workStart, workEnd);
    if (hoursErr) {
      toast.error("Проверьте рабочие часы", { description: hoursErr });
      return;
    }

    try {
      setDefaultWorkHours(workStart, workEnd);
      await update.mutateAsync({
        full_name: fullName.trim() || null,
        currency,
      });
      toast.success("Профиль обновлён");
    } catch (err) {
      toast.error("Ошибка сохранения", { description: (err as Error).message });
    }
  }

  return (
    <div className="animate-rise max-w-xl space-y-6">
      <PageHeader
        title="Профиль"
        description="Личные данные и рабочие настройки"
        actions={
          <Button type="button" variant="outline" size="sm" onClick={signOut}>
            <LogOut className="mr-2 size-4" />
            Выйти
          </Button>
        }
      />

      <form onSubmit={handleSave} className="space-y-5">
        <section className="surface space-y-4 rounded-xl p-5">
          <div className="flex items-center gap-2.5 border-b border-border/60 pb-3">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <User className="size-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold leading-none">Личные данные</h2>
              <p className="mt-1 text-xs text-muted-foreground">Имя мастера и электронная почта</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name">Имя</Label>
              <Input
                id="profile-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Как вас зовут?"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-email">Email</Label>
              <Input
                id="profile-email"
                value={user?.email ?? ""}
                disabled
                readOnly
                className="bg-muted/40 text-muted-foreground"
              />
            </div>
          </div>
        </section>

        <section className="surface space-y-4 rounded-xl p-5">
          <div className="flex items-center gap-2.5 border-b border-border/60 pb-3">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Briefcase className="size-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold leading-none">Рабочие настройки</h2>
              <p className="mt-1 text-xs text-muted-foreground">Валюта расчётов и график по умолчанию</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5">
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

            <div className="space-y-1.5">
              <Label>Рабочие часы по умолчанию</Label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Начало</span>
                  <Input
                    type="time"
                    value={workStart}
                    onChange={(e) => setWorkStart(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-muted-foreground">Окончание</span>
                  <Input
                    type="time"
                    value={workEnd}
                    onChange={(e) => setWorkEnd(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Button type="submit" disabled={update.isPending} className="w-full sm:w-auto">
            <Save className="mr-2 size-4" />
            {update.isPending ? "Сохранение..." : "Сохранить изменения"}
          </Button>
        </div>
      </form>
    </div>
  );
}
