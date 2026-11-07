import { test } from "node:test";
import assert from "node:assert/strict";
import { phoneContact, socialContact } from "./client-contacts";

test("call action uses a normalized tel number", () => {
  assert.deepEqual(phoneContact(" +380 (67) 123-45-67 "), { label: "+380 (67) 123-45-67", href: "tel:+380671234567" });
});

test("Instagram action accepts handles and profile URLs", () => {
  for (const value of ["anna.test", "@anna.test", "@@anna.test", "https://www.instagram.com/anna.test/?hl=ru"]) {
    assert.deepEqual(socialContact(value, "instagram"), { label: "@anna.test", href: "https://www.instagram.com/anna.test" });
  }
});

test("missing contacts provide no actions", () => {
  for (const value of [null, undefined, "", "   "]) {
    assert.equal(phoneContact(value), null);
    assert.equal(socialContact(value, "instagram"), null);
  }
});

test("invalid or foreign profile destinations provide no broken actions", () => {
  assert.equal(phoneContact("not a number"), null);
  assert.equal(socialContact("@", "instagram"), null);
  assert.equal(socialContact("https://example.com/anna", "instagram"), null);
  assert.equal(socialContact("https://t.me/anna", "instagram"), null);
  assert.equal(socialContact("https://instagram.com/direct/inbox", "instagram"), null);
});