import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ImagePlus, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ClientAvatar } from "@/components/ClientAvatar";
import { uploadImage, useClients, useSaveClient } from "@/lib/api";
import {
  CLIENT_NAME_DUPLICATE_MESSAGE,
  CLIENT_PHONE_DUPLICATE_MESSAGE,
  hasDuplicateClientName,
  hasDuplicateClientPhone,
  isClientPhoneDuplicateError,
} from "@/lib/client-validation";
import { LASH_LABELS, type Client, type LashType } from "@/lib/types";

const EMPTY = {
  first_name: "",
  last_name: "",
  phone: "",
  instagram: "",
  birthday: "",
  notes: "",
  lash_type: "" as LashType | "",
  photo_url: null as string | null,
  is_active: true,
};

export function ClientDialog({
  open,
  onOpenChange,
  client,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  client?: Client | null;
}) {
  const save = useSaveClient();
  const { data: clients = [] } = useClients();
  const [form, setForm] = useState(EMPTY);
  const [nameError, setNameError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setNameError("");
    setPhoneError("");
    if (client) {
      setForm({
        first_name: client.first_name,
        last_name: client.last_name ?? "",
        phone: client.phone,
        instagram: client.instagram ?? "",
        birthday: client.birthday ?? "",
        notes: client.notes ?? "",
        lash_type: client.lash_type ?? "",
        photo_url: client.photo_url,
        is_active: client.is_active ?? true,
      });
    } else {
      setForm(EMPTY);
    }
  }, [open, client]);

  const pickPhoto = async (file: File) => {
    setUploading(true);
    try {
      const ref = await uploadImage("client-photos", file);
      setForm((f) => ({ ...f, photo_url: ref }));
    } catch (e) {
      toast.error("Не удалось загрузить фото", { description: (e as Error).message });
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    const firstName = form.first_name.trim();
    const lastName = form.last_name.trim();
    const phone = form.phone.trim();
    if (!firstName) {
      toast.error("Укажите имя клиента");
      return;
    }
    if (!phone) {
      toast.error("Укажите номер телефона");
      return;
    }
    if (!client) {
      const duplicateName = hasDuplicateClientName(clients, firstName, lastName)
        ? CLIENT_NAME_DUPLICATE_MESSAGE
        : "";
      const duplicatePhone = hasDuplicateClientPhone(clients, phone)
        ? CLIENT_PHONE_DUPLICATE_MESSAGE
        : "";
      setNameError(duplicateName);
      setPhoneError(duplicatePhone);
      if (duplicateName || duplicatePhone) {
        toast.error(duplicateName || duplicatePhone, { id: "client-validation" });
        return;
      }
    }
    try {
      await save.mutateAsync({
        ...(client?.id ? { id: client.id } : {}),
        first_name: firstName,
        last_name: lastName || null,
        phone,
        instagram: form.instagram.trim() || null,
        // Retain legacy contact data; Telegram is no longer editable or actionable.
        telegram: client?.telegram ?? null,
        birthday: form.birthday || null,
        notes: form.notes.trim() || null,
        lash_type: form.lash_type ? (form.lash_type as LashType) : null,
        photo_url: form.photo_url,
        is_active: form.is_active,
      });
      toast.success(client ? "Клиент обновлён" : "Клиент добавлен");
      onOpenChange(false);
    } catch (e) {
      if (isClientPhoneDuplicateError(e)) {
        setPhoneError(CLIENT_PHONE_DUPLICATE_MESSAGE);
        toast.error(CLIENT_PHONE_DUPLICATE_MESSAGE, { id: "client-validation" });
        return;
      }
      toast.error("Не удалось сохранить", { description: (e as Error).message });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{client ? "Редактирование клиента" : "Новый клиент"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <ClientAvatar
              photo={form.photo_url}
              name={`${form.first_name || "К"} ${form.last_name}`.trim()}
              className="size-16"
            />
            <div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void pickPhoto(file);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
              >
                {uploading ? (
                  <Loader2 className="mr-2 size-4 animate-spin" />
                ) : (
                  <ImagePlus className="mr-2 size-4" />
                )}
                Фото клиента
              </Button>
              {form.photo_url && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setForm((f) => ({ ...f, photo_url: null }))}
                >
                  Удалить
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="client-first-name">Имя *</Label>
              <Input
                id="client-first-name"
                value={form.first_name}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "client-name-error" : undefined}
                onChange={(e) => {
                  setNameError("");
                  setForm((f) => ({ ...f, first_name: e.target.value }));
                }}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="client-last-name">Фамилия</Label>
              <Input
                id="client-last-name"
                value={form.last_name}
                aria-invalid={Boolean(nameError)}
                aria-describedby={nameError ? "client-name-error" : undefined}
                onChange={(e) => {
                  setNameError("");
                  setForm((f) => ({ ...f, last_name: e.target.value }));
                }}
              />
              {nameError && <p id="client-name-error" role="alert" className="text-sm text-destructive">{nameError}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="client-phone">Телефон *</Label>
              <Input
                id="client-phone"
                value={form.phone}
                placeholder="+380…"
                aria-invalid={Boolean(phoneError)}
                aria-describedby={phoneError ? "client-phone-error" : undefined}
                onChange={(e) => {
                  setPhoneError("");
                  setForm((f) => ({ ...f, phone: e.target.value }));
                }}
              />
              {phoneError && <p id="client-phone-error" role="alert" className="text-sm text-destructive">{phoneError}</p>}
            </div>
            <div className="space-y-2">
              <Label>День рождения</Label>
              <Input
                type="date"
                value={form.birthday}
                onChange={(e) => setForm((f) => ({ ...f, birthday: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Instagram</Label>
              <Input
                value={form.instagram}
                placeholder="@nickname"
                onChange={(e) => setForm((f) => ({ ...f, instagram: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Тип ресниц</Label>
            <Select
              {...(form.lash_type ? { value: form.lash_type } : {})}
              onValueChange={(v) => setForm((f) => ({ ...f, lash_type: v as LashType }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Не указан" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(LASH_LABELS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Заметки</Label>
            <Textarea
              rows={3}
              value={form.notes}
              placeholder="Аллергии, предпочтения, особенности…"
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
            <div>
              <p className="text-sm font-medium">Активный клиент</p>
              <p className="text-xs text-muted-foreground">
                Неактивные клиенты не предлагаются при создании записи
              </p>
            </div>
            <Switch
              checked={form.is_active}
              onCheckedChange={(v) => setForm((f) => ({ ...f, is_active: v }))}
            />
          </div>
        </div>

        <DialogFooter className="grid grid-cols-2 gap-3 sm:space-x-0">
          <Button variant="outline" className="w-full" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button className="w-full" onClick={submit} disabled={save.isPending}>
            {save.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Сохранить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
