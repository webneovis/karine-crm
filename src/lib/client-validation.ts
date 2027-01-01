import { phoneComparisonKey } from "./client-contacts";
import type { Client } from "./types";

export const CLIENT_NAME_DUPLICATE_MESSAGE = "Клиент с таким именем и фамилией уже существует.";
export const CLIENT_PHONE_DUPLICATE_MESSAGE = "Клиент с таким номером телефона уже существует.";

type ClientIdentity = Pick<Client, "first_name" | "last_name" | "phone">;

function normalizedNamePart(value: string | null | undefined) {
  return (value ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("ru-RU");
}

export function hasDuplicateClientName(
  clients: readonly ClientIdentity[],
  firstName: string,
  lastName: string,
) {
  const first = normalizedNamePart(firstName);
  const last = normalizedNamePart(lastName);
  if (!first) return false;
  return clients.some(
    (client) => normalizedNamePart(client.first_name) === first && normalizedNamePart(client.last_name) === last,
  );
}

export function hasDuplicateClientPhone(clients: readonly ClientIdentity[], phone: string) {
  const phoneKey = phoneComparisonKey(phone);
  if (!phoneKey) return false;
  return clients.some((client) => phoneComparisonKey(client.phone) === phoneKey);
}

export function isClientPhoneDuplicateError(error: unknown) {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return message.includes("clients_user_id_phone_key") || (/duplicate key/i.test(message) && /phone/i.test(message));
}
