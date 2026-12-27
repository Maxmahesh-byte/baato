/** Public store WhatsApp given by the owner. Worker WHATSAPP_E164 overrides it. */
export const PUBLISHED_WHATSAPP_E164 = "9779849044030";

export function parseWhatsappE164(raw: string | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (/^9779\d{9}$/.test(digits)) return digits;
  if (/^9\d{9}$/.test(digits)) return `977${digits}`;
  return null;
}

export function publicWhatsappE164(raw?: string): string {
  return parseWhatsappE164(raw) ?? PUBLISHED_WHATSAPP_E164;
}

export function formatWhatsappDisplay(e164: string): string {
  const digits = e164.replace(/\D/g, "");
  if (digits.startsWith("977") && digits.length === 13) return `+977 ${digits.slice(3)}`;
  return digits ? `+${digits}` : "";
}

export function productWhatsappMessage(partName: string, sku: string): string {
  return [
    "Namaste Nepal Auto World,",
    `I am asking about this part: ${partName}`,
    `Part number: ${sku}`,
    "My vehicle (make, model, year):",
  ].join("\n");
}

export function generalWhatsappMessage(): string {
  return "Namaste Nepal Auto World, I need help finding a part. My vehicle (make, model, year):";
}

export type QuoteDraft = {
  vehicle: string;
  year: string;
  part: string;
  photoKind: "part" | "chassis" | "bluebook";
};

export function quoteWhatsappMessage(draft: QuoteDraft): string {
  const photo =
    draft.photoKind === "bluebook"
      ? "Bluebook / registration page"
      : draft.photoKind === "chassis"
        ? "chassis / VIN plate"
        : "the old part";
  return [
    "Namaste Nepal Auto World, I need a quote.",
    `Vehicle: ${draft.vehicle || "(make and model)"}`,
    `Year: ${draft.year || "(year)"}`,
    `Part needed: ${draft.part || "(part name or workshop name)"}`,
    `I will attach a photo of ${photo} in this chat.`,
    "I have covered personal details on any document.",
  ].join("\n");
}

export function quoteMailto(email: string, draft: QuoteDraft): string {
  const subject = `Quote request: ${draft.part || "part"} for ${draft.vehicle || "vehicle"}`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(quoteWhatsappMessage(draft))}`;
}
