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
import { useSaveReminder } from "@/lib/api";
import { toDayKey } from "@/lib/format";
import { SERVICE_COLORS, type Reminder } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ReminderDialog({
  open,
  onOpenChange,
  reminder,
  defaultDay,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  reminder?: Reminder | null;
  defaultDay?: string;
}) {
  const save = useSaveReminder();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [day, setDay] = useState(toDayKey(new Date()));
  const [time, setTime] = useState("");
  const [color, setColor] = useState<string>(SERVICE_COLORS[0] ?? "#c9a227");

  useEffect(() => {
    if (!open) return;
    setTitle(reminder?.title ?? "");
    setDescription(reminder?.description ?? "");
    setDay(reminder?.day ?? defaultDay ?? toDayKey(new Date()));
    setTime(reminder?.time?.slice(0, 5) ?? "");
    setColor(reminder?.color ?? SERVICE_COLORS[0] ?? "#c9a227");
  }, [open, reminder, defaultDay]);

  const submit = async () => {
    if (!title.trim()) {
      toast.error("Укажите текст напоминания");
      return;
    }
    try {
      await save.mutateAsync({
        ...(reminder?.id ? { id: reminder.id } : {}),
        title: title.trim(),
        description: description.trim() || null,
        day,
        time: time || null,
        color,
        is_done: reminder?.is_done ?? false,
      });
      toast.success(reminder ? "Напоминание обновлено" : "Напоминание создано");
      onOpenChange(false);
    } catch (e) {
      toast.error("Не удалось сохранить", { description: (e as Error).message });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{reminder ? "Напоминание" : "Новое напоминание"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Текст *</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Дата</Label>
              <Input type="date" value={day} onChange={(e) => setDay(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Время</Label>
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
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
          <div className="space-y-2">
            <Label>Цвет</Label>
            <div className="flex flex-wrap gap-2">
              {SERVICE_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={cn(
                    "size-8 rounded-full transition-transform",
                    color === c
                      ? "ring-2 ring-ring ring-offset-2 ring-offset-background"
                      : "hover:scale-110",
                  )}
                  aria-label={`Цвет ${c}`}
                />
              ))}
            </div>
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
