import { useEffect, useState } from "react";
import { vehicles } from "@/lib/catalog";
import {
  readSavedVehicle,
  savedVehicleRecord,
  writeSavedVehicle,
  type SavedVehicle,
} from "@/lib/saved-vehicle";
import { trackDemand } from "@/lib/demand";

export function useSavedVehicle() {
  const [saved, setSaved] = useState<SavedVehicle | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setSaved(readSavedVehicle());
    sync();
    setReady(true);
    window.addEventListener("naw-saved-vehicle", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("naw-saved-vehicle", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return { saved, ready, vehicle: savedVehicleRecord(saved) };
}

export function SavedVehicleForm({
  compact = false,
  onSaved,
}: {
  compact?: boolean;
  onSaved?: (slug: string) => void;
}) {
  const { saved, ready } = useSavedVehicle();
  const [slug, setSlug] = useState(vehicles[0]?.slug ?? "");
  const [year, setYear] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (saved) {
      setSlug(saved.slug);
      setYear(saved.year);
    }
  }, [ready, saved]);

  return (
    <form
      className={
        compact
          ? "grid content-start gap-3 self-start rounded-2xl border border-line bg-surface p-4"
          : "grid content-start gap-3 rounded-2xl border border-line bg-surface p-4"
      }
      onSubmit={(event) => {
        event.preventDefault();
        writeSavedVehicle({ slug, year: year.trim() });
        trackDemand("vehicle", slug);
        onSaved?.(slug);
      }}
    >
      {compact ? null : (
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-copper">Saved vehicle</p>
          <p className="mt-1 text-sm text-muted">
            Saved on this device. The catalog can then show parts listed for that model.
          </p>
        </div>
      )}
      <label className="grid gap-1 text-sm">
        Vehicle
        <select
          value={slug}
          onChange={(event) => setSlug(event.target.value)}
          className="h-11 rounded-xl border border-line bg-white px-3"
        >
          {vehicles.map((vehicle) => (
            <option key={vehicle.slug} value={vehicle.slug}>
              {vehicle.name}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 text-sm">
        Year (optional)
        <input
          value={year}
          onChange={(event) => setYear(event.target.value)}
          inputMode="numeric"
          placeholder="2018"
          className="h-11 rounded-xl border border-line bg-white px-3"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="h-11 rounded-full bg-navy px-4 text-sm font-medium text-white">
          Save vehicle
        </button>
        {saved ? (
          <button
            type="button"
            className="h-11 rounded-full border border-line px-4 text-sm"
            onClick={() => writeSavedVehicle(null)}
          >
            Clear
          </button>
        ) : null}
      </div>
    </form>
  );
}
