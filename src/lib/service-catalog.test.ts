import { test } from "node:test";
import assert from "node:assert/strict";
import { categoryServiceColor, categoryServiceCount, groupServicesByCategory, hasDuplicateCatalogName, resolveCategoryFilter, servicesInCategory } from "./service-catalog";

test("category names ignore case", () => {
  assert.equal(hasDuplicateCatalogName([{ id: "a", name: "Косметология" }], "КОСМЕТОЛОГИЯ"), true);
});
test("category names ignore surrounding spaces", () => {
  assert.equal(hasDuplicateCatalogName([{ id: "a", name: "Брови" }], "  Брови  "), true);
});
test("editing a category does not conflict with itself", () => {
  assert.equal(hasDuplicateCatalogName([{ id: "a", name: "Брови" }], "брови", "a"), false);
});
test("service uniqueness spans categories and archived services", () => {
  const services = [{ id: "a", name: "Ламинирование", category_id: "old", is_archived: true }];
  assert.equal(hasDuplicateCatalogName(services, " ЛАМИНИРОВАНИЕ "), true);
});
test("different names remain allowed", () => {
  assert.equal(hasDuplicateCatalogName([{ id: "a", name: "Брови" }], "Ресницы"), false);
});
test("archived services also prevent category deletion", () => {
  const services = [{ category_id: "a", is_archived: true }];
  assert.equal(categoryServiceCount(services, "a"), 1);
});
test("empty categories allow deletion", () => {
  assert.equal(categoryServiceCount([{ category_id: "b" }], "a"), 0);
});
test("deleted active filter falls back to all", () => {
  assert.equal(resolveCategoryFilter([{ id: "a" }], "deleted"), "all");
});
test("category filter includes only that category", () => {
  assert.deepEqual(servicesInCategory([{ category_id: "a" }, { category_id: "b" }, { category_id: null }], "a"), [{ category_id: "a" }]);
});
test("all categories includes uncategorized services", () => {
  assert.equal(servicesInCategory([{ category_id: "a" }, { category_id: null }], "all").length, 2);
});
test("service display color follows category changes", () => {
  const category = { color: "#8aa6c1" };
  assert.equal(categoryServiceColor(category), "#8aa6c1");
  category.color = "#8fbcae";
  assert.equal(categoryServiceColor(category), "#8fbcae");
});

test("groups services by category and sorts alphabetically inside each category", () => {
  const categories = [
    { id: "brows", name: "Брови" },
    { id: "lashes", name: "Ресницы" },
  ];
  const services = [
    { id: "1", name: "Снятие", category_id: "brows" },
    { id: "2", name: "Коррекция", category_id: "brows" },
    { id: "3", name: "Наращивание 2Д", category_id: "lashes" },
    { id: "4", name: "Доп. услуга", category_id: null },
    { id: "5", name: "Наращивание 1Д", category_id: "lashes" },
  ];
  const grouped = groupServicesByCategory(services, categories);
  assert.deepEqual(
    grouped.map((g) => ({ name: g.name, items: g.items.map((i) => i.name) })),
    [
      { name: "Брови", items: ["Коррекция", "Снятие"] },
      { name: "Ресницы", items: ["Наращивание 1Д", "Наращивание 2Д"] },
      { name: "Без категории", items: ["Доп. услуга"] },
    ],
  );
});