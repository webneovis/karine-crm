import { test } from "node:test";
import assert from "node:assert/strict";
import { categoryServiceColor, categoryServiceCount, hasDuplicateCatalogName, resolveCategoryFilter, servicesInCategory } from "./service-catalog";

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