import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/PageHeader";
import { useSignOut } from "@/hooks/useSignOut";
import { useSession } from "@/hooks/useSession";
import { useProfile, useUpdateProfile } from "@/lib/api";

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
  const { user } = useSession();
  const update = useUpdateProfile();
  const signOut = useSignOut();
  const initializedRef = useRef(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [currency, setCurrency] = useState("UAH");

  useEffect(() => {
    if (!profile) return;
    if (initializedRef.current) return;
    initializedRef.current = true;
    setFullName(profile.full_name ?? (user?.user_metadata?.["full_name"] as string | undefined) ?? "");
    setPhone(profile.phone ?? "");
    setCurrency(profile.currency);
  }, [profile, user]);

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
          <Label>Email</Label>
          <Input value={user?.email ?? ""} disabled readOnly />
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
    </div>
  );
}
