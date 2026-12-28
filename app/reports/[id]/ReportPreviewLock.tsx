"use client";

/**
 * Free preview of a report (see ReportPreview in reportData.ts).
 *
 * An account without a paid plan sees the first rows of its report in full.
 * These two pieces show what it does not see, on the desktop and the mobile
 * report alike:
 *
 *   PreviewBanner  one line above the table: how much of the report is
 *                  shown, and the shortage figures of the WHOLE report
 *   LockedRows     below the last visible row: the locked drugs by name and
 *                  NDC with their figures hidden, and the way to unlock
 *
 * Nothing here holds a locked figure. The server sends only the name and
 * NDC of a locked row, so the grey bars stand in for numbers that are not
 * in the page at all.
 */

import { Lock } from "lucide-react";
import { openUpgrade } from "@/lib/api";
import type { ReportPreview } from "./reportData";

// How many locked drugs are listed by name before "and N more".
const LISTED = 8;

const drugs = (n: number) => `${n.toLocaleString()} ${n === 1 ? "drug" : "drugs"}`;

function unlock(preview: ReportPreview, reason: string) {
  openUpgrade({
    reason,
    message: `Your report has ${drugs(preview.totalRows)}. The free plan shows the top ${preview.visibleRows}. Subscribe to see them all.`,
  });
}

function UnlockButton({
  preview,
  reason,
  compact,
}: {
  preview: ReportPreview;
  reason: string;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => unlock(preview, reason)}
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 font-semibold text-white transition-colors hover:bg-slate-700 ${
        compact ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"
      }`}
    >
      <Lock className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
      Unlock full report
    </button>
  );
}

export function PreviewBanner({ preview }: { preview: ReportPreview }) {
  const { totals } = preview;
  return (
    <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-amber-200 bg-amber-50 px-5 py-2">
      <p className="min-w-0 text-xs text-slate-700">
        <span className="font-bold text-slate-900">Free preview.</span> Showing
        the top <b>{preview.visibleRows.toLocaleString()}</b> of{" "}
        <b>{drugs(preview.totalRows)}</b> by billed quantity.
        {totals.drugsShort > 0 && (
          <>
            {" "}
            Across the whole report, <b>{drugs(totals.drugsShort)}</b>{" "}
            {totals.drugsShort === 1 ? "is" : "are"} short by{" "}
            <b>{Math.round(totals.unitsShort).toLocaleString()}</b> units.
          </>
        )}
      </p>
      {preview.lockedRows > 0 && (
        <UnlockButton preview={preview} reason="REPORT_BANNER" compact />
      )}
    </div>
  );
}

export function LockedRows({ preview }: { preview: ReportPreview }) {
  if (preview.lockedRows <= 0) return null;

  const listed = preview.locked.slice(0, LISTED);
  const rest = preview.lockedRows - listed.length;

  return (
    <div className="border-t border-slate-200 bg-white">
      {listed.map((row, i) => (
        <div
          key={`${row.ndc}-${i}`}
          className="flex h-9 items-center gap-3 border-b border-slate-100 px-4"
        >
          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="w-28 shrink-0 truncate font-mono text-[11px] tracking-tight text-slate-500">
            {row.ndc}
          </span>
          <span className="w-56 min-w-0 shrink truncate text-xs font-medium text-slate-700">
            {row.drugName || "—"}
          </span>
          {/* Stand-ins for the figures of this row (not in the page). */}
          <div aria-hidden className="flex min-w-0 flex-1 items-center gap-6 overflow-hidden">
            {[52, 44, 60, 40, 56, 48].map((w, k) => (
              <span
                key={k}
                className="h-2.5 shrink-0 rounded bg-slate-200"
                style={{ width: w }}
              />
            ))}
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-4 py-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">
            {drugs(preview.lockedRows)} in this report{" "}
            {preview.lockedRows === 1 ? "is" : "are"} locked
          </p>
          <p className="text-xs text-slate-500">
            {rest > 0
              ? `The ${listed.length} above and ${rest.toLocaleString()} more. `
              : ""}
            Subscribe to see every drug, its shortages by payer, and to export
            the report.
          </p>
        </div>
        <UnlockButton preview={preview} reason="REPORT_LOCKED_ROWS" />
      </div>
    </div>
  );
}
