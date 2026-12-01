import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Loader2, Pencil, Trash2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useCategories, useDeleteCategory, useSaveCategory, useServices } from "@/lib/api";

export function CategoryDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { data: categories = [] } = useCategories();
  const { data: services = [] } = useServices();
  const save = useSaveCategory();
  const del = useDeleteCategory();
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  useEffect(() => {
    if (!open) { setName(""); setEditingId(null); }
  }, [open]);

  const isDuplicate = (value: string, exceptId?: string) =>
    categories.some((c) => c.id !== exceptId && c.name.trim().toLowerCase() === value.trim().toLowerCase());

  const add = async () => {
    const v = name.trim();
    if (!v) { toast.error("Укажите название категории"); return; }
    if (isDuplicate(v)) { toast.error("Категория с таким названием уже есть"); return; }
    try { await save.mutateAsync({ name: v }); setName(""); toast.success("Категория добавлена"); }
    catch (e) { toast.error("Не удалось сохранить", { description: (e as Error).message }); }
  };

  const rename = async (id: string) => {
    const v = editName.trim();
    if (!v) { toast.error("Укажите название категории"); return; }
    if (isDuplicate(v, id)) { toast.error("Категория с таким названием уже есть"); return; }
    try { await save.mutateAsync({ id, name: v }); setEditingId(null); toast.success("Категория переименована"); }
    catch (e) { toast.error("Не удалось сохранить", { description: (e as Error).message }); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Категории услуг</DialogTitle>
          <DialogDescription>Добавляйте, переименовывайте и удаляйте категории</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {categories.length > 0 && (
            <ul className="divide-y divide-border rounded-xl border border-border">
              {categories.map((c) => {
                const count = services.filter((s) => s.category_id === c.id && !s.is_archived).length;
                return (
                  <li key={c.id} className="flex items-center gap-2 px-4 py-2">
                    {editingId === c.id ? (
                      <>
                        <Input autoFocus value={editName} onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") rename(c.id); if (e.key === "Escape") setEditingId(null); }} />
                        <Button variant="ghost" size="icon" aria-label="Сохранить" onClick={() => rename(c.id)}><Check className="size-4" /></Button>
                        <Button variant="ghost" size="icon" aria-label="Отмена" onClick={() => setEditingId(null)}><X className="size-4" /></Button>
                      </>
                    ) : (
                      <>
                        <p className="min-w-0 flex-1 truncate text-sm">
                          {c.name}<span className="text-muted-foreground"> · {count}</span>
                        </p>
                        <Button variant="ghost" size="icon" aria-label="Переименовать" onClick={() => { setEditingId(c.id); setEditName(c.name); }}><Pencil className="size-4" /></Button>
                        <ConfirmDialog
                          trigger={<Button variant="ghost" size="icon" aria-label="Удалить" className="text-destructive hover:text-destructive"><Trash2 className="size-4" /></Button>}
                          title="Удалить категорию?"
                          description="Услуги этой категории останутся и перейдут в «Без категории»."
                          destructive
                          confirmLabel="Удалить"
                          onConfirm={async () => {
                            try { await del.mutateAsync(c.id); toast.success("Категория удалена"); }
                            catch (e) { toast.error("Не удалось удалить", { description: (e as Error).message }); }
                          }}
                        />
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="space-y-2">
            <Label>Новая категория</Label>
            <Input placeholder="Например, Брови" value={name} onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") add(); }} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={add} disabled={save.isPending}>
            {save.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Добавить категорию
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
