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