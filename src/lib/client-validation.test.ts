import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hasDuplicateClientName,
  hasDuplicateClientPhone,
  isClientPhoneDuplicateError,
} from "./client-validation";

const clients = [
  { first_name: "Анна", last_name: "Иванова", phone: "+380 (67) 123-45-67" },
  { first_name: "Ольга", last_name: null, phone: "+380501112233" },
];

test("new client full name cannot duplicate an existing client", () => {
  assert.equal(hasDuplicateClientName(clients, "  анна  ", "ИВАНОВА"), true);
  assert.equal(hasDuplicateClientName(clients, "Анна", "Петрова"), false);
  assert.equal(hasDuplicateClientName(clients, "Мария", "Иванова"), false);
  assert.equal(hasDuplicateClientName(clients, "Ольга", ""), true);
});

test("new client phone cannot duplicate an existing number in another format", () => {
  assert.equal(hasDuplicateClientPhone(clients, "380671234567"), true);
  assert.equal(hasDuplicateClientPhone(clients, "+38 067 123 45 67"), true);
  assert.equal(hasDuplicateClientPhone(clients, "+380671234568"), false);
});

test("database phone uniqueness errors are recognized for Russian messages", () => {
  assert.equal(
    isClientPhoneDuplicateError(new Error('duplicate key value violates unique constraint "clients_user_id_phone_key"')),
    true,
  );
  assert.equal(isClientPhoneDuplicateError(new Error("permission denied")), false);
});
