"use client";

// Settings → Refer & Earn
//
// "Refer a pharmacy: you both get a month free."
// Shows this pharmacy's own referral code and link, how many free months it
// has earned, and the pharmacies that joined with its code.
// Data: GET /pay/referral/me

import { useEffect, useState } from "react";
import { Check, Copy, Gift, Loader2 } from "lucide-react";
import { toast } from "sonner";
import api, { apiErrorMessage } from "@/lib/api";

type Referral = {
  id: number;
  name: string;
  status: "waiting" | "rewarded" | "cap_reached" | "cancelled";
  created_at: string;
  decided_at: string | null;
};

type ReferralInfo = {
  code: string;
  share_url: string;
  free_months_per_referral: number;
  limit: number;
  used: number;
  left: number;
  waiting_free_months: number;
  waiting_reason?:
    | "no_subscription"
    | "not_paid"
    | "cancelling"
    | "plan_change_scheduled"
    | null;
  referrals: Referral[];
};

// When free months that are waiting will be added, for each reason the
// backend gives.
function waitingNote(reason: ReferralInfo["waiting_reason"], months: number) {
  const they = months === 1 ? "it is" : "they are";
  const They = months === 1 ? "It is" : "They are";
  switch (reason) {
    case "no_subscription":
      return `${They} added to your bill as soon as you have a paid plan running.`;
    case "not_paid":
      return `${They} added once your last payment has gone through.`;
    case "cancelling":
      return `Your plan is set to stop at the end of this period. If you keep your plan, ${they} added to your next bill.`;
    case "plan_change_scheduled":
      return `${They} added right after your planned plan change has happened.`;
    default:
      return `${They} added to your next bill automatically.`;
  }
}

// What each referral status means, in the pharmacy's words.
const STATUS: Record<Referral["status"], { label: string; className: string }> = {
  waiting: {
    label: "Waiting for their first payment",
    className: "bg-yellow-500/10 text-yellow-700",
  },
  rewarded: {
    label: "You earned 1 free month",
    className: "bg-green-500/10 text-green-700",
  },
  cap_reached: {
    label: "Joined (your yearly limit was reached)",
    className: "bg-slate-500/10 text-slate-600",
  },
  cancelled: {
    label: "No free month",
    className: "bg-slate-500/10 text-slate-600",
  },
};

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export default function ReferralPage() {
  const [info, setInfo] = useState<ReferralInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<"code" | "link" | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get(`/pay/referral/me`);
        if (!cancelled) setInfo(res.data);
      } catch (err) {
        if (!cancelled)
          setError(apiErrorMessage(err, "Could not load your referrals"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const copy = async (what: "code" | "link") => {
    if (!info) return;
    const text = what === "code" ? info.code : info.share_url;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      toast.success(what === "code" ? "Code copied" : "Link copied");
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Could not copy. Please select the text and copy it.");
    }
  };

  if (loading)
    return (
      <div className="flex items-center gap-3 text-muted-foreground">
        <Loader2 size={18} className="animate-spin" />
        Loading your referrals...
      </div>
    );

  if (error || !info)
    return (
      <div className="max-w-[640px] border border-border rounded-xl px-5 py-4 text-sm text-muted-foreground">
        {error || "Could not load your referrals"}
      </div>
    );

  const months = info.free_months_per_referral;
  const monthWord = months === 1 ? "a month" : `${months} months`;

  return (
    <div className="max-w-[720px] space-y-6">
      {/* What it is */}
      <div className="border border-border rounded-2xl p-6 bg-background">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-green-500/10 flex items-center justify-center shrink-0">
            <Gift size={20} className="text-green-600" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">
              Refer a pharmacy. You both get {monthWord} free.
            </h3>
            <ol className="mt-2 space-y-1 text-sm text-muted-foreground list-decimal pl-5">
              <li>Share your code or link with another pharmacy.</li>
              <li>
                They enter it when they choose a plan, and their first month is
                free.
              </li>
              <li>
                When they pay their first bill, your next bill is $0.
              </li>
            </ol>
          </div>
        </div>

        {/* Code + link */}
        <div className="mt-5 grid gap-3">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              Your code
            </p>
            <div className="flex gap-2">
              <div className="flex-1 h-11 rounded-lg border border-border bg-muted/40 px-4 flex items-center font-mono text-base font-semibold tracking-wider text-foreground">
                {info.code}
              </div>
              <button
                onClick={() => copy("code")}
                className="h-11 px-4 rounded-lg bg-black text-white text-sm font-semibold hover:opacity-90 flex items-center gap-2 cursor-pointer"
              >
                {copied === "code" ? <Check size={15} /> : <Copy size={15} />}
                Copy code
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
              Your link
            </p>
            <div className="flex gap-2">
              <div className="flex-1 min-w-0 h-11 rounded-lg border border-border bg-muted/40 px-4 flex items-center text-sm text-foreground">
                <span className="truncate">{info.share_url}</span>
              </div>
              <button
                onClick={() => copy("link")}
                className="h-11 px-4 rounded-lg border border-border text-sm font-semibold hover:bg-muted flex items-center gap-2 cursor-pointer shrink-0"
              >
                {copied === "link" ? <Check size={15} /> : <Copy size={15} />}
                Copy link
              </button>
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              A pharmacy that signs up through this link gets your code filled
              in for them.
            </p>
          </div>
        </div>
      </div>

      {/* Earned so far */}
      <div className="border border-border rounded-2xl p-6 bg-background">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Free months earned in the last 12 months
            </p>
            <p className="text-3xl font-bold text-foreground mt-1">
              {info.used}
              <span className="text-base font-medium text-muted-foreground">
                {" "}
                of {info.limit}
              </span>
            </p>
          </div>
          <p className="text-sm text-muted-foreground">
            {info.left > 0
              ? `You can earn ${info.left} more.`
              : "You have reached your limit for now. Contact us if you are referring more pharmacies."}
          </p>
        </div>

        {info.waiting_free_months > 0 && (
          <p className="text-xs text-green-700 mt-4 pt-4 border-t border-border">
            {info.waiting_free_months === 1
              ? "You have 1 free month waiting."
              : `You have ${info.waiting_free_months} free months waiting.`}{" "}
            {waitingNote(info.waiting_reason, info.waiting_free_months)}
          </p>
        )}
      </div>

      {/* Who joined */}
      <div className="border border-border rounded-2xl overflow-hidden bg-background">
        <div className="px-6 py-4 border-b border-border">
          <h3 className="text-base font-semibold text-foreground">
            Pharmacies that joined with your code
          </h3>
        </div>

        {info.referrals.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-muted-foreground">
            Nobody has joined with your code yet.
          </div>
        ) : (
          info.referrals.map((referral) => {
            const status = STATUS[referral.status] || STATUS.cancelled;
            return (
              <div
                key={referral.id}
                className="flex items-center justify-between gap-4 px-6 py-3 border-b border-border last:border-0"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate">
                    {referral.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Joined {formatDate(referral.created_at)}
                  </p>
                </div>
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${status.className}`}
                >
                  {status.label}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
