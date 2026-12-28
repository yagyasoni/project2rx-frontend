/**
 * Single source of truth for report row shape and the derived financial math
 * (shortages, unit, njBilled, rank, highestShortage).
 *
 * Both the desktop and mobile report views import from here. Do NOT duplicate
 * these calculations — two copies would drift and report different dollar
 * figures for the same drug.
 */

import { authFetch } from "@/lib/authFetch";
import { apiErrorMessage, replyErrorMessage } from "@/lib/api";

export interface InventoryRow {
  id: number;
  ndc: string;
  drugName: string;
  rank: number;
  pkgSize: number;
  unit: number;
  totalOrdered: number;
  totalBilled: number;
  totalShortage: number;
  highestShortage: number;
  cost: number;
  amount: number;
  // Commercial
  horizon: number;
  shortageHorizon: number;
  express: number;
  shortageExpress: number;
  cvsCaremark: number;
  shortageCvsCaremark: number;
  optumrx: number;
  shortageOptumrx: number;
  humana: number;
  shortageHumana: number;
  ssc: number;
  shortageSsc: number;
  pdmi: number;
  shortagePdmi: number;
  medimpact: number;
  shortageMedimpact: number;
  primeTherapeutics: number;
  shortagePrimeTherapeutics: number;
  benecard: number;
  shortageBenecard: number;
  // Coupon
  coupon: number;
  shortageCoupon: number;
  // Others
  govMilitary: number;
  shortageGovMilitary: number;
  // Medicare
  medicare: number;
  shortageMedicare: number;
  // Medicaid
  njMedicaid: number;
  shortageNjMedicaid: number;
  // Medicare + Medicaid combined
  njBilled: number;
  shortageNjBilled: number;

  brand: string | null;

  // Aberrant report
  claimsCount: number;
  isAberrant: boolean;
  aberrantCaremarkClaims: number;
  aberrantCaremarkAmount: number;
  caremarkClaimsCount: number;
  caremarkAmountTotal: number;
}

/** Maps the raw API payload to InventoryRow[] and derives every computed field. */
export function normalizeReportRows(json: unknown): InventoryRow[] {
  const data: any[] = Array.isArray(json)
    ? json
    : Array.isArray((json as any)?.inventory)
      ? (json as any).inventory
      : [];

  const norm: InventoryRow[] = data.map((row: any, i: number) => {
    const to = Number(row.total_ordered ?? 0);
    const n = (x: any) => Number(x ?? 0);

    const medicareVal = n(row.medicare);
    const njMedicaidVal = n(row.nj_medicaid ?? row.njMedicaid);
    const njBilledVal = medicareVal + njMedicaidVal;
    const shortageMedicareVal = to - medicareVal;
    const shortageNjMedicaidVal = to - njMedicaidVal;

    return {
      id: row.id ?? i + 1,
      ndc: row.ndc ?? "",
      drugName: (row.drug_name ?? row.drugName ?? "")
        .replace(/\s*\(\d{5}-\d{4}-\d{2}\).*$/, "")
        .trim(),
      brand: row.brand ?? null,
      rank: 0,
      pkgSize: n(row.package_size),
      unit:
        row.package_size > 0
          ? Number((n(row.total_billed) / Number(row.package_size)).toFixed(2))
          : 0,
      totalOrdered: to,
      totalBilled: n(row.total_billed),
      totalShortage:
        row.total_shortage != null
          ? n(row.total_shortage)
          : to - n(row.total_billed),
      highestShortage: 0,
      cost: n(row.cost),
      amount: n(row.total_amount ?? row.amount),
      // Commercial
      horizon: n(row.horizon),
      shortageHorizon: to - n(row.horizon),
      express: n(row.express),
      shortageExpress: to - n(row.express),
      cvsCaremark: n(row.cvs_caremark ?? row.cvsCaremark),
      shortageCvsCaremark: to - n(row.cvs_caremark ?? row.cvsCaremark),
      optumrx: n(row.optumrx),
      shortageOptumrx: to - n(row.optumrx),
      humana: n(row.humana),
      shortageHumana: to - n(row.humana),
      ssc: n(row.ssc),
      shortageSsc: to - n(row.ssc),
      pdmi: n(row.pdmi),
      shortagePdmi: to - n(row.pdmi),
      medimpact: n(row.medimpact),
      shortageMedimpact: to - n(row.medimpact),
      primeTherapeutics: n(row.prime_therapeutics ?? row.primeTherapeutics),
      shortagePrimeTherapeutics:
        to - n(row.prime_therapeutics ?? row.primeTherapeutics),
      benecard: n(row.benecard),
      shortageBenecard: to - n(row.benecard),
      // Coupon
      coupon: n(row.coupon),
      shortageCoupon: to - n(row.coupon),
      // Others
      govMilitary: n(row.gov_military),
      shortageGovMilitary: to - n(row.gov_military),
      // Medicare
      medicare: medicareVal,
      shortageMedicare: shortageMedicareVal,
      // Medicaid
      njMedicaid: njMedicaidVal,
      shortageNjMedicaid: shortageNjMedicaidVal,
      // NJ Billed = njMedicaid + medicare; shortage = ordered - combined billed
      njBilled: njBilledVal,
      shortageNjBilled: to - njBilledVal,
      // Aberrant report
      claimsCount: n(row.claims_count),
      isAberrant: Boolean(row.is_aberrant),
      aberrantCaremarkClaims: n(row.aberrant_caremark_claims),
      aberrantCaremarkAmount: n(row.aberrant_caremark_amount),
      caremarkClaimsCount: n(row.caremark_claims_count),
      caremarkAmountTotal: n(row.caremark_amount_total),
    };
  });

  // Rank by dollar amount, descending.
  [...norm]
    .sort((a, b) => b.amount - a.amount)
    .forEach((r, i) => {
      r.rank = i + 1;
    });

  // Highest shortage = the most negative PBM shortage, or 0 if none are negative.
  norm.forEach((r) => {
    const min = Math.min(
      r.shortageHorizon,
      r.shortageExpress,
      r.shortageCvsCaremark,
      r.shortageOptumrx,
      r.shortageHumana,
      r.shortageSsc,
      r.shortagePdmi,
      r.shortageMedimpact,
      r.shortagePrimeTherapeutics,
      r.shortageBenecard,
      r.shortageCoupon,
      r.shortageGovMilitary,
      r.shortageMedicare,
      r.shortageNjMedicaid,
    );
    r.highestShortage = min < 0 ? min : 0;
  });

  return norm;
}

// ── Free preview ─────────────────────────────────────────────
// An account without a paid plan gets the first rows of its report in full
// (highest billed quantity first). Of every other row the server sends only
// the drug name and NDC, and it sends the totals of the WHOLE report
// (audit-backend: previewReport in controllers/audit.controller.js).
// `rows` of a preview hold the visible rows only, so sorting, filtering,
// ranking and the drill-downs work on them exactly as on a full report.

/** A row the free plan does not show: its name and NDC, no figures. */
export interface LockedReportRow {
  ndc: string;
  drugName: string;
}

export interface ReportPreview {
  visibleRows: number;
  totalRows: number;
  lockedRows: number;
  locked: LockedReportRow[];
  /** Over the whole report, locked rows included. */
  totals: {
    drugs: number;
    drugsShort: number;
    unitsShort: number;
    totalOrdered: number;
    totalBilled: number;
    totalAmount: number;
    caremarkClaims: number;
    caremarkAmount: number;
    aberrantClaims: number;
    aberrantAmount: number;
  };
}

export interface LoadedReport {
  rows: InventoryRow[];
  /** Null for a paying account: `rows` is then the whole report. */
  preview: ReportPreview | null;
}

function normalizeReportPreview(json: unknown): ReportPreview | null {
  const p = (json as any)?.preview;
  if (!p || typeof p !== "object") return null;
  const n = (x: any) => Number(x ?? 0) || 0;
  const t = p.totals ?? {};
  return {
    visibleRows: n(p.visible_rows),
    totalRows: n(p.total_rows),
    lockedRows: n(p.locked_rows),
    locked: (Array.isArray(p.locked) ? p.locked : []).map((r: any) => ({
      ndc: String(r?.ndc ?? ""),
      drugName: String(r?.drug_name ?? "")
        .replace(/\s*\(\d{5}-\d{4}-\d{2}\).*$/, "")
        .trim(),
    })),
    totals: {
      drugs: n(t.drugs),
      drugsShort: n(t.drugs_short),
      unitsShort: n(t.units_short),
      totalOrdered: n(t.total_ordered),
      totalBilled: n(t.total_billed),
      totalAmount: n(t.total_amount),
      caremarkClaims: n(t.caremark_claims),
      caremarkAmount: n(t.caremark_amount),
      aberrantClaims: n(t.aberrant_claims),
      aberrantAmount: n(t.aberrant_amount),
    },
  };
}

/** Fetches the report for an audit: fully normalized rows, and the preview
 *  facts when the account is on the free plan. */
export async function fetchReport(auditId: string): Promise<LoadedReport> {
  const res = await authFetch(
    `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/audits/${auditId}/report`,
  );
  // A refused request ("Audit not found") used to come back as an empty list,
  // so the page showed an empty report with no reason. Raise the server's
  // reason; both report pages already show an empty report on a failure.
  if (!res.ok) throw new ReportLoadError(res.status, await replyErrorMessage(res, REPORT_LOAD_FAILED));
  const json = await res.json();
  return { rows: normalizeReportRows(json), preview: normalizeReportPreview(json) };
}

/** The rows alone (see fetchReport). */
export async function fetchReportRows(auditId: string): Promise<InventoryRow[]> {
  return (await fetchReport(auditId)).rows;
}

const REPORT_LOAD_FAILED = "Could not load this report. Please try again.";

/** A report request the server refused; `message` is what to tell the user. */
export class ReportLoadError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ReportLoadError";
    this.status = status;
  }
}

/** What to tell the user when the report could not be loaded, or null when
 *  nothing should be said: a plan refusal (403) is left to the subscription
 *  popup, as before. */
export function reportLoadMessage(e: unknown): string | null {
  if (e instanceof ReportLoadError) return e.status === 403 ? null : e.message;
  return apiErrorMessage(e, REPORT_LOAD_FAILED);
}
