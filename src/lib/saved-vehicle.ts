import { vehicleBySlug, type Vehicle } from "./catalog.ts";

export const SAVED_VEHICLE_KEY = "naw-saved-vehicle";

export type SavedVehicle = {
  slug: string;
  year: string;
};

export function parseSavedVehicle(raw: string | null): SavedVehicle | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as { slug?: unknown; year?: unknown };
    if (typeof value.slug !== "string" || !vehicleBySlug(value.slug)) return null;
    const year = typeof value.year === "string" ? value.year.trim().slice(0, 8) : "";
    return { slug: value.slug, year };
  } catch {
    return null;
  }
}

export function readSavedVehicle(): SavedVehicle | null {
  if (typeof window === "undefined") return null;
  return parseSavedVehicle(window.localStorage.getItem(SAVED_VEHICLE_KEY));
}

export function writeSavedVehicle(next: SavedVehicle | null) {
  if (typeof window === "undefined") return;
  if (!next) window.localStorage.removeItem(SAVED_VEHICLE_KEY);
  else window.localStorage.setItem(SAVED_VEHICLE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event("naw-saved-vehicle"));
}

export function savedVehicleRecord(saved: SavedVehicle | null): Vehicle | null {
  return saved ? (vehicleBySlug(saved.slug) ?? null) : null;
}

/** Compatibility is shown only when the catalog row names this vehicle. */
export function partListsVehicle(part: { vehicles: string[] }, slug: string | undefined): boolean {
  return Boolean(slug && part.vehicles.includes(slug));
}
