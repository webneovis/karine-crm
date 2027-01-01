/** Accept a saved handle or a profile URL, never an arbitrary external destination. */
export function socialContact(value: string | null | undefined, platform: "instagram") {
  let handle = value?.trim() ?? "";
  if (!handle) return null;
  if (/^(?:https?:\/\/|(?:www\.)?(?:t\.me|telegram\.me|instagram\.com)\/)/i.test(handle)) {
    try {
      const url = new URL(/^https?:\/\//i.test(handle) ? handle : `https://${handle}`);
      const host = url.hostname.toLowerCase().replace(/^www\./, "");
      const allowed = ["instagram.com"];
      if (!allowed.includes(host)) return null;
      handle = url.pathname.replace(/^\/+|\/+$/g, "");
    } catch {
      return null;
    }
  }
  handle = handle.replace(/^@+/, "").replace(/\/+$/, "");
  const valid = /^[a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+)*$/;
  if (!valid.test(handle)) return null;
  return { label: `@${handle}`, href: `https://www.${platform}.com/${handle}` };
}

export function phoneContact(value: string | null | undefined) {
  const label = value?.trim() ?? "";
  const number = label.replace(/[\s().-]/g, "");
  if (!/^\+?\d+$/.test(number)) return null;
  return { label, href: `tel:${number}` };
}
/** Compare the same phone number regardless of spaces, punctuation or a leading plus. */
export function phoneComparisonKey(value: string | null | undefined) {
  return value?.replace(/\D/g, "") ?? "";
}
