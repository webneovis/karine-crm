import { useEffect, useState, type CSSProperties } from "react";
import { toast } from "sonner";
import { Loader2, Palette, Pencil, Trash2 } from "lucide-react";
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
import { SERVICE_COLORS, type ServiceCategory } from "@/lib/types";
import { cn } from "@/lib/utils";
import { categoryServiceCount, hasDuplicateCatalogName } from "@/lib/service-catalog";

const DEFAULT_COLOR = SERVICE_COLORS[0] ?? "#8aa6c1";

export function CategoryDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { data: categories = [] } = useCategories();
  const { data: services = [] } = useServices();
  const save = useSaveCategory();
  const del = useDeleteCategory();
  const [editing, setEditing] = useState<ServiceCategory | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState(DEFAULT_COLOR);
  const [error, setError] = useState<string | null>(null);

  const reset = () => { setEditing(null); setName(""); setColor(DEFAULT_COLOR); setError(null); };
  useEffect(() => { if (!open) reset(); }, [open]);

  const startEdit = (c: ServiceCategory) => { setEditing(c); setName(c.name); setColor(c.color); setError(null); };

  const submit = async () => {
    const v = name.trim();
    if (!v) { setError("Укажите название категории"); return; }
    if (hasDuplicateCatalogName(categories, v, editing?.id)) {
      setError("Категория с таким названием уже есть"); return;
    }
    try {
      await save.mutateAsync({ ...(editing ? { id: editing.id } : {}), name: v, color });
      toast.success(editing ? "Категория обновлена" : "Категория добавлена");
      reset();
      onOpenChange(false);
    } catch (e) {
      const msg = (e as Error).message;
      if (msg.includes("service_categories_user_name_uniq")) setError("Категория с таким названием уже есть");
      else toast.error("Не удалось сохранить", { description: msg });
    }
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
                const count = categoryServiceCount(services, c.id);
                return (
                  <li key={c.id} className={cn("flex items-center gap-2 px-4 py-2", editing?.id === c.id && "bg-accent/40")}>
                    <span className="catalog-color-fill size-3 shrink-0 rounded-full" style={{ "--catalog-color": c.color } as CSSProperties} />
                    <p className="min-w-0 flex-1 truncate text-sm">
                      {c.name}<span className="text-muted-foreground"> · {count}</span>
                    </p>
                    <Button variant="ghost" size="icon" aria-label="Редактировать" onClick={() => startEdit(c)}><Pencil className="size-4" /></Button>
                    {count > 0 ? (
                      <Button variant="ghost" size="icon" aria-label="Удалить" className="text-destructive hover:text-destructive"
                        onClick={() => toast.error("Категорию нельзя удалить", { description: "Сначала перенесите услуги в другую категорию или удалите их." })}>
                        <Trash2 className="size-4" />
                      </Button>
                    ) : (
                      <ConfirmDialog
                        trigger={<Button variant="ghost" size="icon" aria-label="Удалить" className="text-destructive hover:text-destructive"><Trash2 className="size-4" /></Button>}
                        title="Удалить категорию?"
                        description={`Категория «${c.name}» будет удалена.`}
                        destructive
                        confirmLabel="Удалить"
                        onConfirm={async () => {
                          try { await del.mutateAsync(c.id); if (editing?.id === c.id) reset(); toast.success("Категория удалена"); }
                          catch (e) {
                            const msg = (e as Error).message;
                            toast.error("Не удалось удалить", { description: msg.includes("category_has_services") ? "Сначала перенесите услуги в другую категорию или удалите их." : msg });
                          }
                        }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="space-y-2">
            <Label htmlFor="category-name">Название категории *</Label>
            <Input id="category-name" placeholder="Например, Брови" value={name} aria-invalid={!!error} aria-describedby={error ? "category-name-error" : undefined}
              onChange={(e) => { setName(e.target.value); setError(null); }}
              onKeyDown={(e) => { if (e.key === "Enter") submit(); }} />
            {error && <p id="category-name-error" role="alert" className="text-sm text-destructive">{error}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="category-color">Цвет категории</Label>
            <div className="flex flex-wrap items-center gap-2">
              {SERVICE_COLORS.map((c) => (
                <Button key={c} variant="ghost" size="icon" type="button" onClick={() => setColor(c)} style={{ "--catalog-color": c } as CSSProperties} aria-label={`Цвет ${c}`} aria-pressed={color.toLowerCase() === c}
                  className={cn("catalog-color-fill size-8 rounded-full p-0 transition-transform", color.toLowerCase() === c ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : "hover:scale-110")} />
              ))}
              <div className="relative flex size-8 items-center justify-center rounded-full border border-border bg-secondary text-secondary-foreground" title="Свой цвет">
                <Palette className="size-4" />
                <input id="category-color" type="color" aria-label="Свой цвет" value={color} onChange={(e) => setColor(e.target.value)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
              </div>
              {!SERVICE_COLORS.includes(color.toLowerCase()) && <span className="catalog-color-fill size-8 rounded-full ring-2 ring-ring ring-offset-2 ring-offset-background" style={{ "--catalog-color": color } as CSSProperties} />}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={submit} disabled={save.isPending}>
            {save.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
            Сохранить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
