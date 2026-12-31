import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSaveTimeBlock, useUpdateTimeBlock } from "@/lib/api";
import { breakTimeError } from "@/lib/calendar";
import { formatDayTitle } from "@/lib/format";
import type { TimeBlock } from "@/lib/types";

export function BreakDialog({ day, block, workStart, workEnd, others, appointments, onClose }: {
  day: string;
  block: TimeBlock | null;
  workStart: string;
  workEnd: string;
  others: Array<{ start_time: string; end_time: string }>;
  appointments: Array<{ start_time: string; end_time: string }>;
  onClose: () => void;
}) {
  const save = useSaveTimeBlock();
  const update = useUpdateTimeBlock();
  const [draft, setDraft] = useState({ start: block?.start_time.slice(0, 5) ?? "", end: block?.end_time.slice(0, 5) ?? "", title: block?.title ?? "" });
  const [submitted, setSubmitted] = useState(false);
  const [closing, setClosing] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const error = breakTimeError(draft.start, draft.end, workStart, workEnd, others, appointments);
  const pending = save.isPending || update.isPending;
  const visibleError = pending || closing ? null : (saveError ?? (submitted || (draft.start && draft.end) ? error : null));
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg sm:max-w-md">
      <DialogHeader className="text-left">
        <DialogTitle>{block ? "Редактировать перерыв" : "Добавить перерыв"}</DialogTitle>
        <DialogDescription className="capitalize">{formatDayTitle(new Date(`${day}T12:00:00`))} · {workStart}–{workEnd}</DialogDescription>
      </DialogHeader>
      <form className="space-y-5" onSubmit={async (event) => {
        event.preventDefault();
        setSubmitted(true);
        setSaveError(null);
        if (error || pending) return;
        const input = { day, start_time: draft.start, end_time: draft.end, title: draft.title.trim() || "Перерыв" };
        try {
          if (block) await update.mutateAsync({ ...input, id: block.id });
          else await save.mutateAsync(input);
          setClosing(true);
          toast.success(block ? "Перерыв сохранён" : "Перерыв добавлен");
          onClose();
        } catch (err) {
          setSaveError(err instanceof Error ? err.message : "Не удалось сохранить перерыв. Попробуйте ещё раз.");
        }
      }}>
        <div className="grid grid-cols-2 gap-3">
          <label className="min-w-0 space-y-2 text-sm" htmlFor="break-start">Начало
            <Input id="break-start" type="time" required value={draft.start} aria-invalid={Boolean(visibleError)} aria-describedby={visibleError ? "break-error" : undefined} onChange={(event) => { setSaveError(null); setDraft({ ...draft, start: event.target.value }); }} />
          </label>
          <label className="min-w-0 space-y-2 text-sm" htmlFor="break-end">Окончание
            <Input id="break-end" type="time" required value={draft.end} aria-invalid={Boolean(visibleError)} onChange={(event) => { setSaveError(null); setDraft({ ...draft, end: event.target.value }); }} />
          </label>
        </div>
        <label className="block space-y-2 text-sm" htmlFor="break-reason">Причина <span className="text-muted-foreground">(необязательно)</span>
          <Input id="break-reason" maxLength={200} placeholder="Обед, личные дела…" value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} />
        </label>
        {visibleError && <p id="break-error" role="alert" className="text-sm text-destructive">{visibleError}</p>}
        <DialogFooter className="gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Отмена</Button>
          <Button type="submit" disabled={pending || Boolean(error)}>{pending ? "Сохранение…" : block ? "Сохранить" : "Добавить"}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}