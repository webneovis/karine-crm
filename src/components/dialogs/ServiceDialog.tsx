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
import { useCategories, useSaveService } from "@/lib/api";
import { SERVICE_COLORS, type Service } from "@/lib/types";
import { cn } from "@/lib/utils";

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
  const [duration, setDuration] = useState(120);
  const [price, setPrice] = useState(0);
  const [color, setColor] = useState<string>(SERVICE_COLORS[0] ?? "#c9a227");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    setName(service?.name ?? "");
    setCategoryId(service?.category_id ?? "none");
    setDuration(service?.duration_min ?? 120);
    setPrice(Number(service?.price ?? 0));
    setColor(service?.color ?? SERVICE_COLORS[0] ?? "#c9a227");
    setDescription(service?.description ?? "");
    setIsActive(service?.is_active ?? true);
  }, [open, service]);

  const submit = async () => {
    if (!name.trim()) {
      toast.error("Укажите название услуги");
      return;
    }
    if (duration <= 0) {
      toast.error("Длительность должна быть больше нуля");
      return;
    }
    try {
      await save.mutateAsync({
        ...(service?.id ? { id: service.id } : {}),
        name: name.trim(),
        category_id: categoryId === "none" ? null : categoryId,
        duration_min: duration,
        price,
        color,
        description: description.trim() || null,
        is_active: isActive,
      });
      toast.success(service ? "Услуга обновлена" : "Услуга добавлена");
      onOpenChange(false);
    } catch (e) {
      toast.error("Не удалось сохранить", { description: (e as Error).message });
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
            <Label>Название *</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} />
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
                onChange={(e) => setDuration(Number(e.target.value))}
              />
            </div>
            <div className="space-y-2">
              <Label>Стоимость *</Label>
              <Input
                type="number"
                min={0}
                step={50}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Цвет в календаре</Label>
            <div className="flex flex-wrap gap-2">
              {SERVICE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={cn(
                    "size-8 rounded-full transition-transform",
                    color === c ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : "hover:scale-110",
                  )}
                  aria-label={`Цвет ${c}`}
                />
              ))}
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

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button onClick={submit} disabled={save.isPending}>
            {save.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Сохранить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
