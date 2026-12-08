"use client";

// Admin dashboard → "Referrals" button
//
// One window with every referral (who referred whom, and what came of it)
// and every free month given (by a referral or by the admin).
// Data: GET /pay/admin/referrals

import { useEffect, useState } from "react";
import { Gift, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import adminApi from "@/lib/adminApi";
import { apiErrorMessage } from "@/lib/api";
import {
  REFERRAL_REASON_LABEL,
  REFERRAL_STATUS_LABEL,
  referralStatusClass,
} from "@/components/admin/ReferralPanel";

type ReferralStatus = "waiting" | "rewarded" | "cap_reached" | "cancelled";

type ReferralRow = {
  id: number;
  code: string;
  status: ReferralStatus;
  status_reason: string | null;
  created_at: string;
  decided_at: string | null;
  referrer_name: string;
  referrer_email: string;
  referred_name: string;
  referred_email: string;
};

type GrantRow = {
  id: number;
  name: string;
  email: string;
  months: number;
  reason: "referral" | "admin";
  note: string | null;
  status: "pending" | "applied" | "cancelled";
  created_at: string;
};

const formatDate = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "N/A";

export default function ReferralsOverview() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"referrals" | "grants">("referrals");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [referrals, setReferrals] = useState<ReferralRow[]>([]);
  const [grants, setGrants] = useState<GrantRow[]>([]);
  const [defaultLimit, setDefaultLimit] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.get(`/pay/admin/referrals`);
      setReferrals(res.data.referrals || []);
      setGrants(res.data.grants || []);
      setDefaultLimit(res.data.default_limit ?? null);
      setError("");
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load referrals"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) load();
  }, [open]);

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

  const rewarded = referrals.filter((r) => r.status === "rewarded").length;
  const waiting = referrals.filter((r) => r.status === "waiting").length;
  const monthsGiven = grants
    .filter((g) => g.status !== "cancelled")
    .reduce((sum, g) => sum + g.months, 0);

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="cursor-pointer gap-1.5 text-xs font-semibold"
      >
        <Gift size={13} />
        Referrals
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl max-h-[85vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gift size={16} /> Referrals and free months
            </DialogTitle>
            <DialogDescription className="text-xs">
              Refer a pharmacy, both get a month free. The referrer is rewarded
              when the new pharmacy pays its first real bill
              {defaultLimit !== null
                ? `, up to ${defaultLimit} free months in 12 months unless raised for that pharmacy.`
                : "."}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "Referrals", value: referrals.length },
              { label: "Rewarded / waiting", value: `${rewarded} / ${waiting}` },
              { label: "Free months given", value: monthsGiven },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-border p-3"
              >
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">
                  {item.label}
                </div>
                <div className="text-lg font-bold text-foreground mt-0.5">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-1 border-b border-border">
            {(
              [
                { id: "referrals", label: `Referrals (${referrals.length})` },
                { id: "grants", label: `Free months given (${grants.length})` },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`cursor-pointer px-3 py-2 text-xs font-semibold border-b-2 -mb-px ${
                  tab === item.id
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="overflow-y-auto flex-1 min-h-[160px]">
            {loading ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground p-4">
                <Loader2 size={13} className="animate-spin" /> Loading…
              </div>
            ) : error ? (
              <p className="text-xs text-muted-foreground p-4">{error}</p>
            ) : tab === "referrals" ? (
              referrals.length === 0 ? (
                <p className="text-xs text-muted-foreground p-4">
                  No pharmacy has joined with a referral code yet.
                </p>
              ) : (
                referrals.map((referral) => (
                  <div
                    key={referral.id}
                    className="px-1 py-3 border-b border-border last:border-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-foreground">
                        <strong>{referral.referrer_name}</strong>
                        <span className="text-muted-foreground"> referred </span>
                        <strong>{referral.referred_name}</strong>
                      </div>
                      <div className="text-[10px] text-muted-foreground truncate">
                        {referral.code} · joined {formatDate(referral.created_at)}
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
                        {REFERRAL_STATUS_LABEL[referral.status] ||
                          referral.status}
                      </span>
                      {referral.status === "waiting" && (
                        <button
                          onClick={() => cancelReferral(referral.id)}
                          disabled={cancellingId === referral.id}
                          className="cursor-pointer text-[10px] font-semibold text-destructive hover:underline disabled:opacity-50"
                        >
                          {cancellingId === referral.id
                            ? "Cancelling…"
                            : "Cancel"}
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )
            ) : grants.length === 0 ? (
              <p className="text-xs text-muted-foreground p-4">
                No free months have been given yet.
              </p>
            ) : (
              grants.map((grant) => (
                <div
                  key={grant.id}
                  className="px-1 py-3 border-b border-border last:border-0 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-foreground">
                      <strong>{grant.name}</strong>
                      <span className="text-muted-foreground">
                        {" "}
                        · {grant.months} month{grant.months === 1 ? "" : "s"} ·{" "}
                        {grant.reason === "referral"
                          ? "Referral"
                          : "Given by admin"}
                      </span>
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
        </DialogContent>
      </Dialog>
    </>
  );
}
