type NamedItem = { id: string; name: string };

export function hasDuplicateCatalogName(items: readonly NamedItem[], name: string, editingId?: string) {
  const normalized = name.trim().toLowerCase();
  return items.some((item) => item.id !== editingId && item.name.trim().toLowerCase() === normalized);
}

export function categoryServiceCount(services: readonly { category_id: string | null }[], categoryId: string) {
  return services.filter((service) => service.category_id === categoryId).length;
}

export function resolveCategoryFilter(categories: readonly { id: string }[], selected: string) {
  return categories.some((category) => category.id === selected) ? selected : "all";
}

export function servicesInCategory<T extends { category_id: string | null }>(services: readonly T[], selected: string) {
  return services.filter((service) => selected === "all" || service.category_id === selected);
}

// The stored service color is only a legacy projection for appointment snapshots.
export function categoryServiceColor(category: { color: string } | null) {
  return category?.color ?? "#7c8ea3";
}

/** Groups services by category (preserving category order, uncategorized last) and sorts alphabetically within each group. */
export function groupServicesByCategory<T extends { name: string; category_id: string | null }>(
  services: readonly T[],
  categories: readonly { id: string; name: string }[],
) {
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, "ru", { sensitivity: "base" });
  const groups: Array<{ id: string | null; name: string; items: T[] }> = [];

  for (const category of categories) {
    const items = services.filter((s) => s.category_id === category.id).sort(byName);
    if (items.length > 0) groups.push({ id: category.id, name: category.name, items });
  }

  const uncategorized = services.filter((s) => !s.category_id || !categories.some((c) => c.id === s.category_id)).sort(byName);
  if (uncategorized.length > 0) {
    groups.push({ id: null, name: "Без категории", items: uncategorized });
  }

  return groups;
}