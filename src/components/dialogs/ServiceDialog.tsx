import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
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
import { useCategories, useSaveService, useServices } from "@/lib/api";
import type { Service } from "@/lib/types";
import { hasDuplicateCatalogName } from "@/lib/service-catalog";

export function ServiceDialog({
  open,
  onOpenChange,
  service,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  service?: Service | null;
}) {
  const { data: categories = [] } = useCategories();
  const save = useSaveService();

  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState<string>("none");
  const [duration, setDuration] = useState("");
  const [price, setPrice] = useState("");
  const { data: services = [] } = useServices();
  const [nameError, setNameError] = useState<string | null>(null);
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    setName(service?.name ?? "");
    setCategoryId(service?.category_id ?? "none");
    setDuration(service ? String(service.duration_min) : "");
    setPrice(service ? String(Number(service.price)) : "");
    setNameError(null);
    setDescription(service?.description ?? "");
    setIsActive(service?.is_active ?? true);
  }, [open, service]);

  const submit = async () => {
    if (!name.trim()) {
      setNameError("Укажите название услуги");
      return;
    }
    if (hasDuplicateCatalogName(services, name, service?.id)) {
      setNameError("Услуга с таким названием уже есть");
      return;
    }
    const parsedDuration = Number(duration);
    if (!duration.trim() || Number.isNaN(parsedDuration) || parsedDuration <= 0) {
      toast.error("Укажите длительность больше нуля");
      return;
    }
    const parsedPrice = Number(price);
    if (!price.trim() || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      toast.error("Укажите корректную стоимость");
      return;
    }
    try {
      await save.mutateAsync({
        ...(service?.id ? { id: service.id } : {}),
        name: name.trim(),
        category_id: categoryId === "none" ? null : categoryId,
        duration_min: parsedDuration,
        price: parsedPrice,
        description: description.trim() || null,
        is_active: isActive,
      });
      toast.success(service ? "Услуга обновлена" : "Услуга добавлена");
      onOpenChange(false);
    } catch (e) {
      if ((e as Error).message.includes("services_user_name_uniq")) setNameError("Услуга с таким названием уже есть");
      else toast.error("Не удалось сохранить", { description: (e as Error).message });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{service ? "Редактирование услуги" : "Новая услуга"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="service-name">Название *</Label>
            <Input id="service-name" value={name} aria-invalid={!!nameError} aria-describedby={nameError ? "service-name-error" : undefined} onChange={(e) => { setName(e.target.value); setNameError(null); }} />
            {nameError && <p id="service-name-error" role="alert" className="text-sm text-destructive">{nameError}</p>}
          </div>

          <div className="space-y-2">
            <Label>Категория</Label>
            <Select value={categoryId} onValueChange={setCategoryId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Без категории</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Длительность, мин *</Label>
              <Input
                type="number"
                min={5}
                step={5}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Стоимость *</Label>
              <Input
                type="number"
                min={0}
                step={50}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Описание</Label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3">
            <div>
              <p className="text-sm font-medium">Активная услуга</p>
              <p className="text-xs text-muted-foreground">
                Неактивные услуги не предлагаются при создании записи
              </p>
            </div>
            <Switch checked={isActive} onCheckedChange={setIsActive} />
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
