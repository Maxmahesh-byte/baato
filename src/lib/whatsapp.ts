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

export function productWhatsappMessage(partName: string, sku: string, vehicle?: string): string {
  return [
    "Namaste Nepal Auto World,",
    `I am asking about this part: ${partName}`,
    `Part number: ${sku}`,
    vehicle?.trim() ? `Vehicle: ${vehicle.trim()}` : "My vehicle (make, model, year):",
  ].join("\n");
}

export function quotePriceWhatsappMessage(partName: string, sku: string, vehicle: string): string {
  return [
    "Namaste Nepal Auto World,",
    "Please send the price for this listed part.",
    `Part: ${partName}`,
    `Part number: ${sku}`,
    vehicle.trim() ? `Vehicle: ${vehicle.trim()}` : "My vehicle (make, model, year):",
  ].join("\n");
}

export function quotePriceMailto(
  email: string,
  partName: string,
  sku: string,
  vehicle: string,
): string {
  const subject = `Price request: ${partName}`;
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
    quotePriceWhatsappMessage(partName, sku, vehicle),
  )}`;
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
      ? "the Bluebook vehicle page"
      : draft.photoKind === "chassis"
        ? "the chassis plate"
        : "the old part";
  const lines = ["Namaste Nepal Auto World, I need a quote."];
  if (draft.vehicle.trim()) lines.push(`Vehicle: ${draft.vehicle.trim()}`);
  if (draft.year.trim()) lines.push(`Year: ${draft.year.trim()}`);
  if (draft.part.trim()) lines.push(`Part: ${draft.part.trim()}`);
  lines.push(`I will attach a photo of ${photo}.`);
  if (draft.photoKind === "bluebook") {
    lines.push("Personal details on the Bluebook are covered.");
  }
  return lines.join("\n");
}

export function quoteMailto(email: string, draft: QuoteDraft): string {
  const subject = draft.part.trim()
    ? `Quote request: ${draft.part.trim()}`
    : "Quote request";
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(quoteWhatsappMessage(draft))}`;
}
