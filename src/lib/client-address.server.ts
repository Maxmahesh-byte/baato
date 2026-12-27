import { getRequest } from "@tanstack/react-start/server";

/** Best-effort client address for the rate-limit bucket. Not a billing identity. */
export function clientAddress(): string {
  try {
    const request = getRequest();
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
    const ip =
      request.headers.get("cf-connecting-ip")?.trim() ||
      forwarded ||
      request.headers.get("x-real-ip")?.trim() ||
      "local";
    return ip.slice(0, 80).replace(/[^\w.:]/g, "") || "local";
  } catch {
    return "local";
  }
}
