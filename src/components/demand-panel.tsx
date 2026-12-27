import { useEffect, useState } from "react";
import { adminDemandCsv, adminDemandReport } from "@/lib/admin.functions";
import type { DemandReport, DemandRow } from "@/lib/analytics";
import { formatNprFromPaisa } from "@/lib/money";
import { vehicleName } from "@/lib/catalog";

const RANGES = [7, 30, 90] as const;

function saveCsv(filename: string, csv: string) {
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function labelFor(kind: string, dim: string) {
  if (kind === "vehicle") return vehicleName(dim) || dim;
  return dim;
}

function DemandTable({
  title,
  rows,
  kind,
  empty,
  extraHeader,
}: {
  title: string;
  rows: DemandRow[];
  kind: string;
  empty: string;
  extraHeader?: string;
}) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h3 className="font-display text-2xl tracking-wide">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty}</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[16rem] text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2 pr-3 font-medium">Item</th>
                {extraHeader ? <th className="py-2 pr-3 font-medium">{extraHeader}</th> : null}
                <th className="py-2 font-medium">Count</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.dim}-${row.extra}`} className="border-b border-line/70">
                  <td className="py-2 pr-3">{labelFor(kind, row.dim)}</td>
                  {extraHeader ? (
                    <td className="py-2 pr-3 tabular-nums text-muted">
                      {kind === "search" && row.n
                        ? Math.round(row.metric / row.n)
                        : row.extra || "—"}
                    </td>
                  ) : null}
                  <td className="py-2 tabular-nums">{row.n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export function DemandPanel() {
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [report, setReport] = useState<DemandReport | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setBusy(true);
    setError("");
    void adminDemandReport({ data: { days } }).then((result) => {
      if (cancelled) return;
      setBusy(false);
      if (!result.ok) {
        setReport(null);
        setError(result.error);
        return;
      }
      setReport(result.report);
    });
    return () => {
      cancelled = true;
    };
  }, [days]);

  async function exportCsv() {
    setBusy(true);
    setError("");
    const result = await adminDemandCsv({ data: { days } });
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    saveCsv(result.filename, result.csv);
  }

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl tracking-wide">Demand</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Daily counts for searches, part views, quote clicks, and orders. A WhatsApp or email
            click is not a received message. Contact notes and completed orders are counted from
            the shop records.
          </p>
        </div>
        <button
          type="button"
          disabled={busy || !report}
          onClick={() => void exportCsv()}
          className="h-11 rounded-full border border-line px-4 text-sm disabled:opacity-60"
        >
          Download CSV
        </button>
      </div>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {RANGES.map((range) => (
          <button
            key={range}
            type="button"
            onClick={() => setDays(range)}
            className={`shrink-0 rounded-full border px-3 py-2 text-sm ${days === range ? "border-copper text-copper" : "border-line text-muted"}`}
          >
            Last {range} days
          </button>
        ))}
      </div>
      {error ? <p className="mt-4 text-sm text-copper">{error}</p> : null}
      {report ? (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Orders</p>
              <p className="mt-2 font-display text-4xl tabular-nums">{report.orders}</p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Revenue</p>
              <p className="mt-2 font-display text-4xl tabular-nums">{formatNprFromPaisa(report.revenuePaisa)}</p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Contact notes</p>
              <p className="mt-2 font-display text-4xl tabular-nums">{report.inquiries}</p>
            </div>
          </div>
          <p className="mt-3 text-sm text-muted">
            {report.from} to {report.to}. Counts older than 90 days are removed.
          </p>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <DemandTable
              title="Most searched"
              rows={report.searches}
              kind="search"
              extraHeader="Avg results"
              empty="No searches in this period."
            />
            <DemandTable
              title="Searches with no results"
              rows={report.zeroSearches}
              kind="search"
              extraHeader="Results"
              empty="No empty searches in this period."
            />
            <DemandTable
              title="Most viewed parts"
              rows={report.partViews}
              kind="part"
              empty="No part views in this period."
            />
            <DemandTable
              title="Vehicles selected"
              rows={report.vehicles}
              kind="vehicle"
              empty="No vehicle selections in this period."
            />
            <DemandTable
              title="WhatsApp clicks"
              rows={report.whatsappClicks}
              kind="part"
              extraHeader="From"
              empty="No WhatsApp clicks in this period."
            />
            <DemandTable
              title="Email clicks"
              rows={report.emailClicks}
              kind="part"
              extraHeader="From"
              empty="No email clicks in this period."
            />
            <DemandTable
              title="Photo quote clicks"
              rows={report.quoteRequests}
              kind="part"
              extraHeader="Channel"
              empty="No photo-quote clicks in this period."
            />
            <DemandTable
              title="Added to dispatch list"
              rows={report.cartAdds}
              kind="part"
              empty="No dispatch-list adds in this period."
            />
            <DemandTable
              title="Traffic source"
              rows={report.traffic}
              kind="traffic"
              empty="No traffic sources in this period."
            />
            <DemandTable
              title="Parts on completed orders"
              rows={report.orderedParts}
              kind="part"
              extraHeader="SKU"
              empty="No completed orders in this period."
            />
          </div>
        </>
      ) : busy ? (
        <p className="mt-6 text-sm text-muted">Loading demand counts…</p>
      ) : null}
    </section>
  );
}
