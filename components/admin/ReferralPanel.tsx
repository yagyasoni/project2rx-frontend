"use client";

// Admin dashboard → pharmacy detail panel → "Free Months & Referrals"
//
// For the pharmacy that is open in the panel:
//   - give free months (the next N bills are $0; the billing cycle is not touched)
//   - see and change how many free months it may earn from referrals in 12 months
//   - see the pharmacies it referred, and cancel a referral that has not paid out
//   - see every free month it was given
//
// Data: GET /pay/admin/referrals/user/:userId

import { useCallback, useEffect, useState } from "react";
import { Gift, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import adminApi from "@/lib/adminApi";
import { apiErrorMessage } from "@/lib/api";

type ReferralStatus = "waiting" | "rewarded" | "cap_reached" | "cancelled";

type MadeReferral = {
  id: number;
  name: string;
  email: string;
  status: ReferralStatus;
  status_reason: string | null;
  created_at: string;
  decided_at: string | null;
};

type Grant = {
  id: number;
  months: number;
  reason: "referral" | "admin";
  note: string | null;
  status: "pending" | "applied" | "cancelled";
  created_at: string;
  applied_at: string | null;
};

type PanelData = {
  code: string | null;
  default_limit: number;
  limit: number;
  custom_limit: number | null;
  used: number;
  left: number;
  referrals: MadeReferral[];
  referred_by: { name: string; email: string; status: ReferralStatus } | null;
  grants: Grant[];
  free_now: {
    can_give: boolean;
    reason: string | null;
    free_bills_left: number;
    free_until: string | null;
  };
};

export const REFERRAL_STATUS_LABEL: Record<ReferralStatus, string> = {
  waiting: "Waiting for first payment",
  rewarded: "Rewarded",
  cap_reached: "Limit reached, no reward",
  cancelled: "No reward",
};

export const REFERRAL_REASON_LABEL: Record<string, string> = {
  same_card: "paid with the referrer's card",
  left_before_first_payment: "left before the first payment",
  cancelled_by_admin: "cancelled by admin",
};

export const referralStatusClass = (status: ReferralStatus) =>
  status === "rewarded"
    ? "bg-teal-100 text-teal-800"
    : status === "waiting"
      ? "bg-amber-100 text-amber-800"
      : "bg-muted text-muted-foreground";

const formatDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "N/A";

export default function ReferralPanel({
  userId,
  pharmacyName,
}: {
  userId: string;
  pharmacyName: string;
}) {
  const [data, setData] = useState<PanelData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [months, setMonths] = useState("1");
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [giving, setGiving] = useState(false);

  const [limitInput, setLimitInput] = useState("");
  const [savingLimit, setSavingLimit] = useState(false);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.get(`/pay/admin/referrals/user/${userId}`);
      setData(res.data);
      setLimitInput(String(res.data.limit));
      setError("");
    } catch (err) {
      setData(null);
      setError(apiErrorMessage(err, "Could not load free months and referrals"));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // A different pharmacy was opened: start clean.
  useEffect(() => {
    setLoading(true);
    setData(null);
    setMonths("1");
    setNote("");
    setConfirming(false);
    load();
  }, [load]);

  const monthCount = Number(months);
  const monthsValid =
    Number.isInteger(monthCount) && monthCount >= 1 && monthCount <= 12;

  const giveFreeMonths = async () => {
    if (!monthsValid) return;
    setGiving(true);
    try {
      const res = await adminApi.post(`/pay/admin/free-months`, {
        userId,
        months: monthCount,
        note: note.trim() || null,
      });
      toast.success(res?.data?.message || "Free months added");
      setNote("");
      setMonths("1");
      setConfirming(false);
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not give free months"));
      setConfirming(false);
    } finally {
      setGiving(false);
    }
  };

  const saveLimit = async (value: number | null) => {
    setSavingLimit(true);
    try {
      await adminApi.post(`/pay/admin/referral-limit`, {
        userId,
        limit: value,
      });
      toast.success(
        value === null
          ? "Back to the normal limit"
          : `Limit set to ${value} free months in 12 months`,
      );
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not save the limit"));
    } finally {
      setSavingLimit(false);
    }
  };

  const cancelReferral = async (id: number) => {
    setCancellingId(id);
    try {
      await adminApi.post(`/pay/admin/referrals/${id}/cancel`);
      toast.success("Referral cancelled");
      await load();
    } catch (err) {
      toast.error(apiErrorMessage(err, "Could not cancel the referral"));
    } finally {
      setCancellingId(null);
    }
  };

  const heading = (
    <h3 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-1 flex items-center gap-1.5">
      <Gift size={12} /> Free Months & Referrals
    </h3>
  );

  if (loading)
    return (
      <div>
        {heading}
        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-3">
          <Loader2 size={13} className="animate-spin" /> Loading…
        </div>
      </div>
    );

  if (error || !data)
    return (
      <div>
        {heading}
        <p className="text-[11px] text-muted-foreground mt-2">
          {error || "Could not load free months and referrals"}
        </p>
      </div>
    );

  const limitNumber = Number(limitInput);
  const limitValid =
    limitInput.trim() !== "" &&
    Number.isInteger(limitNumber) &&
    limitNumber >= 0 &&
    limitNumber <= 120;
  const free = data.free_now;

  return (
    <div>
      {heading}
      <p className="text-[11px] text-muted-foreground mb-3">
        Free months make the next bills $0. The billing date and the plan stay
        the same, and normal billing starts again afterwards.
      </p>

      <div className="space-y-3">
        {/* ── Give free months ─────────────────────────────── */}
        <div className="rounded-lg border border-border p-4">
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="text-xs font-semibold text-foreground">
              Free months on the subscription now
            </span>
            <span className="text-xs font-bold text-foreground">
              {free.free_bills_left > 0
                ? `Next ${free.free_bills_left} bill${free.free_bills_left === 1 ? "" : "s"} $0`
                : "None"}
            </span>
          </div>

          {free.can_give ? (
            <>
              <div className="flex gap-2">
                <div className="w-24 shrink-0">
                  <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                    Months
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={12}
                    value={months}
                    onChange={(e) => {
                      setMonths(e.target.value);
                      setConfirming(false);
                    }}
                    className="h-9 text-xs mt-1"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                    Reason (optional)
                  </label>
                  <Input
                    value={note}
                    maxLength={300}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Why these months are given"
                    className="h-9 text-xs mt-1"
                  />
                </div>
              </div>

              {!confirming ? (
                <Button
                  onClick={() => setConfirming(true)}
                  disabled={!monthsValid}
                  className="w-full mt-3 cursor-pointer"
                  size="sm"
                >
                  Give free months
                </Button>
              ) : (
                <div className="mt-3 rounded-md bg-muted/50 p-3">
                  <p className="text-[11px] text-foreground leading-relaxed">
                    Give{" "}
                    <strong>
                      {monthCount} free month{monthCount === 1 ? "" : "s"}
                    </strong>{" "}
                    to <strong>{pharmacyName}</strong>? Their next{" "}
                    {free.free_bills_left + monthCount} bill
                    {free.free_bills_left + monthCount === 1 ? "" : "s"} will
                    be $0.
                  </p>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirming(false)}
                      disabled={giving}
                      className="cursor-pointer"
                    >
                      Back
                    </Button>
                    <Button
                      size="sm"
                      onClick={giveFreeMonths}
                      disabled={giving}
                      className="cursor-pointer"
                    >
                      {giving ? (
                        <>
                          <Loader2 size={13} className="animate-spin mr-1.5" />
                          Giving…
                        </>
                      ) : (
                        "Yes, give"
                      )}
                    </Button>
                  </div>
                </div>
              )}
              {!monthsValid && (
                <p className="text-[10px] text-destructive mt-1.5">
                  Enter a whole number from 1 to 12.
                </p>
              )}
            </>
          ) : (
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {free.reason ||
                "Free months can only be added to a paid subscription that is running."}
            </p>
          )}
        </div>

        {/* ── Referral code and limit ──────────────────────── */}
        <div className="rounded-lg border border-border p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-foreground">
              Referral code
            </span>
            <span className="text-xs font-mono font-semibold text-foreground">
              {data.code || "Not created yet"}
            </span>
          </div>

          {data.referred_by && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-foreground">
                Referred by
              </span>
              <span className="text-xs text-foreground truncate">
                {data.referred_by.name}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-foreground">
              Earned from referrals (last 12 months)
            </span>
            <span className="text-xs font-bold text-foreground">
              {data.used} of {data.limit}
            </span>
          </div>

          <div className="pt-3 border-t border-border">
            <label className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
              Limit for this pharmacy (free months in 12 months)
            </label>
            <div className="flex gap-2 mt-1">
              <Input
                type="number"
                min={0}
                max={120}
                value={limitInput}
                onChange={(e) => setLimitInput(e.target.value)}
                className="h-9 text-xs w-24"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => saveLimit(limitNumber)}
                disabled={
                  savingLimit || !limitValid || limitNumber === data.limit
                }
                className="cursor-pointer"
              >
                {savingLimit ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  "Save limit"
                )}
              </Button>
              {data.custom_limit !== null && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => saveLimit(null)}
                  disabled={savingLimit}
                  className="cursor-pointer text-[11px]"
                >
                  Back to normal ({data.default_limit})
                </Button>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1.5">
              {data.custom_limit === null
                ? `Normal limit: ${data.default_limit}. Raise it for a pharmacy that brings in more users.`
                : `Raised for this pharmacy. The normal limit is ${data.default_limit}.`}
            </p>
          </div>
        </div>

        {/* ── Pharmacies it referred ───────────────────────── */}
        <div className="rounded-lg border border-border overflow-hidden">
          <div className="px-4 py-2.5 bg-muted/30 border-b border-border text-xs font-semibold text-foreground">
            Pharmacies it referred ({data.referrals.length})
          </div>
          {data.referrals.length === 0 ? (
            <div className="px-4 py-3 text-[11px] text-muted-foreground">
              No referrals yet.
            </div>
          ) : (
            data.referrals.map((referral) => (
              <div
                key={referral.id}
                className="px-4 py-2.5 border-b border-border last:border-0 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground truncate">
                    {referral.name}
                  </div>
                  <div className="text-[10px] text-muted-foreground truncate">
                    Joined {formatDate(referral.created_at)}
                    {referral.status_reason &&
                    REFERRAL_REASON_LABEL[referral.status_reason]
                      ? ` · ${REFERRAL_REASON_LABEL[referral.status_reason]}`
                      : ""}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${referralStatusClass(referral.status)}`}
                  >
                    {REFERRAL_STATUS_LABEL[referral.status] || referral.status}
                  </span>
                  {referral.status === "waiting" && (
                    <button
                      onClick={() => cancelReferral(referral.id)}
                      disabled={cancellingId === referral.id}
                      className="cursor-pointer text-[10px] font-semibold text-destructive hover:underline disabled:opacity-50"
                    >
                      {cancellingId === referral.id ? "Cancelling…" : "Cancel"}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* ── Free months given ────────────────────────────── */}
        <div className="rounded-lg border border-border overflow-hidden">
          <div className="px-4 py-2.5 bg-muted/30 border-b border-border text-xs font-semibold text-foreground">
            Free months given ({data.grants.length})
          </div>
          {data.grants.length === 0 ? (
            <div className="px-4 py-3 text-[11px] text-muted-foreground">
              None so far.
            </div>
          ) : (
            data.grants.map((grant) => (
              <div
                key={grant.id}
                className="px-4 py-2.5 border-b border-border last:border-0 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-foreground">
                    {grant.months} month{grant.months === 1 ? "" : "s"} ·{" "}
                    {grant.reason === "referral" ? "Referral" : "Given by admin"}
                  </div>
                  <div className="text-[10px] text-muted-foreground truncate">
                    {formatDate(grant.created_at)}
                    {grant.note ? ` · ${grant.note}` : ""}
                  </div>
                </div>
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                    grant.status === "applied"
                      ? "bg-teal-100 text-teal-800"
                      : grant.status === "pending"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {grant.status === "applied"
                    ? "On the subscription"
                    : grant.status === "pending"
                      ? "Waiting to be added"
                      : "Cancelled"}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
