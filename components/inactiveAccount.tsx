"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import axios from "axios";

import {
  Mail,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  CreditCard,
  Lock,
  Check,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import { toast } from "sonner";
import api, {
  ACCOUNT_DELETED_EVENT,
  ACCOUNT_RECHECK_EVENT,
  UPGRADE_EVENT,
  isAccountDeleted,
  signOutToSignIn,
  type FreeTier,
  type UpgradeDetail,
} from "@/lib/api";
import { getMetaCookies, getGA4ClientId, trackEvent } from "@/lib/gtm";

// =========================================
// PLANS — 3 fixed tiers (single-select)
// base         → $99  → inventory_reports_access
// professional → $249 → inventory_reports_access + inventory_view_access
// full_access  → $399 → all access (drug lookup + leads + everything)
// =========================================

const plans = [
  {
    id: "base",
    name: "Base",
    price: "$99",
    period: "/month",
    trial: "14-day free trial with coupon code",
    description:
      "Core audit reconciliation and reporting for independent pharmacies.",
    features: [
      "Automated audit reconciliation",
      "Unlimited inventory audits",
      "Audit-ready report exports",
      "BIN / PCN / Group lookup",
      "Step-by-step compliance guide",
    ],
    highlighted: false,
  },
  {
    id: "professional",
    name: "Professional",
    price: "$249",
    period: "/month",
    trial: "14-day free trial with coupon code",
    badge: "Most Popular",
    description:
      "Everything in Base, plus real-time inventory visibility and insights.",
    features: [
      "Everything in Base",
      "Live inventory visibility",
      "Multi-group pharmacy reporting",
      "Advanced dispensing insights",
      "Continuous data sync",
    ],
    highlighted: true,
  },
  {
    id: "full_access",
    name: "Full Access",
    price: "$399",
    period: "/month",
    trial: "14-day free trial with coupon code",
    badge: "Best Value",
    savings: "Pays for itself with a single recovered chargeback",
    valueNote: "All premium modules included — Drug Lookup, Leads",
    description:
      "The complete AuditProRx suite — every compliance, lookup, and growth module.",
    features: [
      "Everything in Professional",
      "Full Drug Lookup system",
      "Pharmacy growth leads",
      "Priority support",
    ],
    highlighted: true,
  },
];

/** open: app usable · loading: status still being checked · locked: paywall showing */
export type GateState = "open" | "loading" | "locked";

type Props = {
  /** Reports the gate state so the layout can make the page behind the paywall
   *  inert and answer stray interactions with the subscription toast. */
  onGateChange?: (state: GateState) => void;
};

export default function InactiveAccount({ onGateChange }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const [status, setStatus] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const paymentStatusRef = useRef<string | null>(null);
  paymentStatusRef.current = paymentStatus;
  const [loading, setLoading] = useState(true);

  // Single-select now (no more add-ons)
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  const [couponCode, setCouponCode] = useState("");
  const [codeStatus, setCodeStatus] = useState<{
    valid: boolean;
    message: string;
    /** "referral" or "trial", as the server named an accepted code. */
    type?: string;
  } | null>(null);
  // The code box is closed while the automatic free trial is what checkout
  // will apply; "Use a referral code instead" opens it.
  const [codeOpen, setCodeOpen] = useState(false);
  const [checkingCode, setCheckingCode] = useState(false);

  const [showPlans, setShowPlans] = useState(false);

  // Free tier: an active account without a plan uses the app (reports with
  // the first rows shown, BIN search, a few leads and drug lookups). It is
  // not stopped by this popup any more. The plans screen opens only when
  // the user asks for it or runs into a limit (UPGRADE_EVENT, lib/api.ts),
  // and it can be closed again.
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const upgradeOpenRef = useRef(false);
  // Why the plans screen opened ("You have used your 2 free drug lookups…").
  const [upgradeNote, setUpgradeNote] = useState<string | null>(null);
  // The free-tier facts sent with the subscription; null from an older server.
  const [freeTier, setFreeTier] = useState<FreeTier | null>(null);

  // Stripe sends a customer who has just paid back to …/Mainpage?payment=success.
  // The payment reaches the server a few seconds later, so the status is
  // checked quickly for a while (see isWaiting below). Read during the first
  // render: Mainpage removes the query in its own effect.
  const returnedFromCheckoutAt = useRef<number | null>(null);
  if (returnedFromCheckoutAt.current === null && typeof window !== "undefined") {
    returnedFromCheckoutAt.current =
      new URLSearchParams(window.location.search).get("payment") === "success"
        ? Date.now()
        : 0;
  }

  const prevStatusRef = useRef<string | null>(null);
  const prevPaymentRef = useRef<string | null>(null);

  // The account behind this login was deleted (an admin removed it while the
  // user was still signed in). The login key keeps working for up to 3 hours,
  // so without this the popup fell back to "Subscription Required".
  const [accountGone, setAccountGone] = useState(false);
  const accountGoneRef = useRef(false);

  // =========================================
  // FETCH USER + SUB STATUS
  // =========================================

  useEffect(() => {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    const cancelNext = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    // Show "Account No Longer Exists" and stop asking: nothing can change.
    const markAccountGone = () => {
      accountGoneRef.current = true;
      cancelNext();
      setAccountGone(true);
      setLoading(false);
    };

    const fetchAll = async () => {
      if (accountGoneRef.current) return;
      try {
        const [userRes, subRes] = await Promise.all([
          api.get(`/auth/users`),
          api.get(`/pay/subscription/${userId}`),
        ]);

        const users = userRes.data?.users || userRes.data;

        // A pharmacy login always gets its own row back. An EMPTY list means
        // there is no such account any more. (The current server says so with
        // its own "account deleted" reply, handled in the catch below; an
        // empty list is what the server sent before that.)
        if (Array.isArray(users) && users.length === 0) {
          markAccountGone();
          return;
        }

        const currentUser = users.find((u: any) => u.id === userId);
        const newStatus = currentUser?.status || null;

        const subscription = subRes.data.subscription;
        setFreeTier(subRes.data.free_tier ?? null);

        // Access is driven by the ACTUAL access flags only.
        // IMPORTANT: admin_override is intentionally NOT treated as access on
        // its own. The backend's grant-access always sets admin_override=true
        // (and status='active') on conflict — even when every access flag is
        // being set to false during a revoke. If we keyed off admin_override
        // here, a revoked grant would leave admin_override=true with all flags
        // false, and the paywall would stay hidden ("admin access granted" but
        // no popup). Keying off the flags means a revoked grant (all flags
        // false) correctly shows the paywall again.
        const hasAccess =
          subscription?.inventory_reports_access ||
          subscription?.inventory_view_access ||
          subscription?.drug_lookup_access ||
          subscription?.leads_access ||
          subscription?.full_access;

        // The paywall shows the real state of the subscription:
        //   past_due  the last payment failed. The subscription still exists
        //             in Stripe, so the customer must fix the payment on the
        //             billing page, not buy a second subscription.
        //   canceled  the subscription ended; the customer can pick a plan
        //             and subscribe again.
        const paymentFailed =
          subscription?.status === "past_due" ||
          subscription?.status === "unpaid";

        const newPaymentStatus = hasAccess
          ? "active"
          : paymentFailed
            ? "past_due"
            : subscription?.status === "canceled"
              ? "canceled"
              : "no_subscription";

        if (prevStatusRef.current === null && prevPaymentRef.current === null) {
          prevStatusRef.current = newStatus;
          prevPaymentRef.current = newPaymentStatus;
          setStatus(newStatus);
          setPaymentStatus(newPaymentStatus);
          setLoading(false);
          return;
        }

        if (
          prevStatusRef.current !== newStatus ||
          prevPaymentRef.current !== newPaymentStatus
        ) {
          window.location.reload();
        }

        prevStatusRef.current = newStatus;
        prevPaymentRef.current = newPaymentStatus;
      } catch (err) {
        if (isAccountDeleted(err)) {
          markAccountGone();
          return;
        }
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    // How often the status is checked, while the tab is visible:
    //   waiting  → every 5 seconds. Someone who has just paid (or was just
    //              activated by the admin) is waiting to be let in, and the
    //              payment reaches us a few seconds after Stripe sends them
    //              back.
    //   app open → every 60 seconds.
    // A hidden tab does not check at all; it checks once when it is shown
    // again.
    // "Waiting" is: a popup that stops the app (inactive account, failed
    // payment), the plans screen being open, or the two minutes after
    // coming back from the Stripe payment page. A free account that is
    // simply using the app is not waiting for anything.
    const WAITING_MS = 5000;
    const OPEN_MS = 60000;
    const AFTER_CHECKOUT_MS = 120000;

    const isWaiting = () => {
      if (
        prevStatusRef.current === "active" &&
        prevPaymentRef.current === "active"
      )
        return false;
      const freeAccount =
        prevStatusRef.current === "active" &&
        (prevPaymentRef.current === "no_subscription" ||
          prevPaymentRef.current === "canceled");
      if (!freeAccount) return true;
      if (upgradeOpenRef.current) return true;
      const returned = returnedFromCheckoutAt.current || 0;
      return returned > 0 && Date.now() - returned < AFTER_CHECKOUT_MS;
    };

    const scheduleNext = () => {
      cancelNext();
      if (stopped || accountGoneRef.current) return;
      if (document.visibilityState !== "visible") return;
      timer = setTimeout(
        () => {
          fetchAll().finally(scheduleNext);
        },
        isWaiting() ? WAITING_MS : OPEN_MS,
      );
    };

    const onVisibility = () => {
      cancelNext();
      if (document.visibilityState === "visible") {
        fetchAll().finally(scheduleNext);
      }
    };

    // Any request on any page can be the first to learn that the account
    // was deleted or made inactive (lib/api.ts turns those replies into
    // these events). React at once instead of waiting for the next check.
    const onAccountDeleted = () => markAccountGone();

    let lastRecheck = 0;
    const onAccountRecheck = () => {
      // one page can fire many refused requests together: check once
      if (Date.now() - lastRecheck < 2000) return;
      lastRecheck = Date.now();
      cancelNext();
      fetchAll().finally(scheduleNext);
    };

    fetchAll().finally(scheduleNext);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener(ACCOUNT_DELETED_EVENT, onAccountDeleted);
    window.addEventListener(ACCOUNT_RECHECK_EVENT, onAccountRecheck);

    return () => {
      stopped = true;
      cancelNext();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener(ACCOUNT_DELETED_EVENT, onAccountDeleted);
      window.removeEventListener(ACCOUNT_RECHECK_EVENT, onAccountRecheck);
    };
  }, []);

  // Opens the plans screen for a free account.
  const openPlans = (detail?: UpgradeDetail) => {
    upgradeOpenRef.current = true;
    setUpgradeNote(detail?.message ?? null);
    setShowPlans(true);
    setUpgradeOpen(true);
  };

  // Closes it again. A plan picked on the pricing page is forgotten here, so
  // the screen does not come back on the next page.
  const closePlans = () => {
    upgradeOpenRef.current = false;
    setUpgradeOpen(false);
    setShowPlans(false);
    setUpgradeNote(null);
    try {
      localStorage.removeItem("selectedPlan");
    } catch {
      /* ignore */
    }
  };

  // A locked item was clicked, or the server said a free limit is used up.
  useEffect(() => {
    const onUpgrade = (e: Event) => {
      const detail = (e as CustomEvent<UpgradeDetail>).detail || {};
      trackEvent({
        event: "upgrade_prompt",
        upgrade_reason: detail.reason || "unknown",
      });
      // An account that already has a plan (Base or Professional reaching a
      // Full Access feature) changes its plan in Settings. The plans screen
      // here is for accounts without a subscription: checkout would refuse.
      if (paymentStatusRef.current === "active") {
        if (!detail.auto) router.push("/settings");
        return;
      }
      openPlans(detail);
    };
    window.addEventListener(UPGRADE_EVENT, onUpgrade);
    return () => window.removeEventListener(UPGRADE_EVENT, onUpgrade);
  }, []);

  // A plan picked on the pricing page before sign-up (…/auth?mode=signup&plan=…)
  // is kept in localStorage by the sign-up page. Open the plan screen with
  // that plan already selected. The customer can still change it, enter a
  // code, or close the screen and use the free plan. The note is cleared
  // when checkout starts or the screen is closed.
  useEffect(() => {
    if (status !== "active") return;
    if (paymentStatus !== "no_subscription" && paymentStatus !== "canceled")
      return;
    let picked: string | null = null;
    try {
      picked = localStorage.getItem("selectedPlan");
    } catch {
      /* ignore */
    }
    if (picked && plans.some((plan) => plan.id === picked)) {
      setSelectedPlan(picked);
      openPlans();
    }
  }, [status, paymentStatus]);

  // A referral code from a referral link (…/auth?mode=signup&ref=…) is kept
  // in localStorage by the sign-up page. A pharmacy that has never subscribed
  // gets it typed into the "Have a code?" box and checked, so it sees
  // "your first month is free" without doing anything. It can still clear the
  // box or type another code. The note stays until a payment has gone
  // through (see Mainpage): a pharmacy that leaves the Stripe payment page and
  // comes back finds the code in the box again.
  const linkCodeUsedRef = useRef(false);
  useEffect(() => {
    if (linkCodeUsedRef.current) return;
    if (status !== "active" || paymentStatus !== "no_subscription") return;
    let linkCode: string | null = null;
    try {
      linkCode = localStorage.getItem("referralCode");
    } catch {
      /* ignore */
    }
    if (!linkCode) return;
    linkCodeUsedRef.current = true;
    const fromLink = linkCode;
    setCouponCode(fromLink);
    applyCode(fromLink, { quiet: true }).then((result) => {
      // Accepted, or it could not be checked right now: leave it in the box.
      if (!result || result.valid) return;
      // The server says this pharmacy cannot use the link's code (it is its
      // own code, or it has subscribed before, ...). Left in the box it
      // would stop the checkout, so it is taken out again and forgotten.
      setCouponCode((current) => (current === fromLink ? "" : current));
      setCodeStatus({
        valid: false,
        message: `The code from your referral link was not applied. ${result.message}`,
      });
      try {
        localStorage.removeItem("referralCode");
      } catch {
        /* ignore */
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, paymentStatus]);

  // =========================================
  // PLAN SELECT (single-select)
  // =========================================

  const selectPlan = (planId: string) => {
    setSelectedPlan((prev) => (prev === planId ? null : planId));
  };

  // =========================================
  // APPLY CODE: trial code or referral code (live validation)
  // =========================================

  // Checks the code in the box: a trial code or another pharmacy's referral
  // code (the server tells which). "given" is used when the code comes from a
  // referral link; "quiet" then shows the result under the box only, with no
  // pop-up message.
  // Returns what the server said ({ valid, message }), or null when the code
  // could not be checked.
  const applyCode = async (
    given?: string,
    opts?: { quiet?: boolean },
  ): Promise<{ valid: boolean; message: string } | null> => {
    const code = (typeof given === "string" ? given : couponCode).trim();
    if (!code) {
      setCodeStatus(null);
      return null;
    }

    try {
      setCheckingCode(true);
      const userId = localStorage.getItem("userId");

      const res = await api.post(`/pay/validate-trial-code`, {
        userId,
        code,
      });

      const result: { valid: boolean; message: string } = res.data.valid
        ? { valid: true, message: res.data.message }
        : { valid: false, message: res.data.reason };
      setCodeStatus(
        result.valid ? { ...result, type: res.data.type } : result,
      );
      if (!opts?.quiet) {
        if (result.valid) toast.success(result.message);
        else toast.error(result.message);
      }
      return result;
    } catch (err: any) {
      const msg = err?.response?.data?.error || "Could not validate code";
      setCodeStatus({ valid: false, message: msg });
      if (!opts?.quiet) toast.error(msg);
      return null;
    } finally {
      setCheckingCode(false);
    }
  };

  // =========================================
  // PAYMENT
  // =========================================

  const handleCheckout = async () => {
    if (!selectedPlan) {
      toast.error("Please select a subscription plan");
      return;
    }

    try {
      const userId = localStorage.getItem("userId");
      const email = localStorage.getItem("userEmail");

      const res = await api.post(`/pay/create-checkout-session`, {
        userId,
        email,
        plan: selectedPlan, // single string — matches new backend
        // The one code box: a trial code (free trial) or a referral code
        // (first month free). The server works out which it is.
        trialCode: couponCode.trim() || null,
        ...getMetaCookies(), // Meta CAPI match keys, sent by the webhook
        // GA4: lets the server-side "begin_checkout" event join this browser's
        // session (the browser no longer sends that event itself).
        ga4ClientId: getGA4ClientId(),
      });

      // The referral code from a link is kept here on purpose: the payment
      // page can still be left without paying.
      try {
        localStorage.removeItem("selectedPlan");
      } catch {
        /* ignore */
      }

      // "trial" or "referral", from the server. With a referral code the
      // first month is free, but it is not a trial. (An older server sends
      // nothing: any code is then a trial code, as before.)
      const codeType: string | null =
        res.data.code_type ?? (couponCode.trim() ? "trial" : null);

      const planPrice = Number(
        plans.find((p) => p.id === selectedPlan)?.price.replace(/[^0-9.]/g, "") ?? 0,
      );
      try {
        localStorage.setItem(
          "pendingCheckout",
          JSON.stringify({
            plan: selectedPlan,
            value: codeType === "referral" ? 0 : planPrice,
            trial: codeType === "trial",
          }),
        );
      } catch {
        /* ignore */
      }

      toast.success("Redirecting to Stripe...");
      window.location.href = res.data.url;
    } catch (err: any) {
      console.error(err);
      toast.error(
        err?.response?.data?.error || "Failed to create checkout session",
      );
    }
  };

  // =========================================
  // PAYMENT PAST DUE → Stripe billing page (update the card, pay the invoice)
  // =========================================

  const openBillingPortal = async () => {
    try {
      const userId = localStorage.getItem("userId");
      const res = await api.post(`/pay/update-subscription`, { userId });
      window.location.href = res.data.url;
    } catch (err: any) {
      toast.error(
        err?.response?.data?.error ||
          "Could not open the billing page. Please contact support.",
      );
    }
  };

  // What the gate renders: null (app usable), the loading spinner, or one of
  // the paywall screens. Computed in one place so the layout can also be told
  // whether the app behind it must be inert.
  const renderGate = (): ReactNode => {
    // =========================================
    // ALLOW ROUTES
    // =========================================

    if (
      pathname === "/" ||
      pathname === "/cancel" ||
      pathname === "/success" ||
      pathname.startsWith("/privacy-policy") ||
      pathname.startsWith("/terms-of-service") ||
      pathname.startsWith("/cancellation-policy") ||
      pathname.startsWith("/auth") ||
      pathname.startsWith("/reset-password") ||
      pathname.startsWith("/admin") ||
      pathname.startsWith("/admin-dashboard") ||
      pathname.startsWith("/info-page") ||
      pathname.startsWith("/agreements") ||
      pathname.startsWith("/feedbacks") ||
      pathname.startsWith("/publishing") ||
      pathname.startsWith("/supplier-mappings") ||
      pathname.startsWith("/master-sheet") ||
      pathname.startsWith("/master-sheet-queue") ||
      pathname.startsWith("/ndc-sheet") ||
      pathname.startsWith("/report-listings") ||
      pathname.startsWith("/support") ||
      pathname.startsWith("/company")
    ) {
      return null;
    }

    // =========================================
    // ACCOUNT DELETED
    // Comes before everything else: with no account there is nothing to
    // pay for and nothing to activate.
    // =========================================

    if (accountGone) {
      return (
        <div className="fixed inset-0 z-[13000] bg-black/55 backdrop-blur-sm flex items-center justify-center px-4">
          <div
            role="alertdialog"
            aria-labelledby="account-gone-title"
            aria-describedby="account-gone-text"
            className="w-full max-w-md border border-zinc-200 bg-white rounded-lg shadow-2xl p-7"
          >
            <div className="flex items-start gap-4">
              <div className="h-11 w-11 rounded-md bg-red-50 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5 text-red-500" />
              </div>

              <div className="flex-1">
                <h2
                  id="account-gone-title"
                  className="text-[20px] font-semibold text-zinc-900"
                >
                  Account No Longer Exists
                </h2>
                <p
                  id="account-gone-text"
                  className="mt-1 text-sm text-zinc-500 leading-relaxed"
                >
                  This account has been removed. Please contact support.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              <Button
                className="h-11 rounded-md text-sm font-medium"
                onClick={() => {
                  window.open(
                    "https://mail.google.com/mail/?view=cm&fs=1&to=support@auditprorx.com",
                    "_blank",
                  );
                }}
              >
                <Mail className="h-4 w-4 mr-2" />
                Contact Support
              </Button>

              {/* Clears the saved login from this browser, then opens the
                  sign-in page. */}
              <Button
                variant="outline"
                className="h-11 rounded-md border-zinc-300"
                onClick={signOutToSignIn}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to sign in
              </Button>
            </div>
          </div>
        </div>
      );
    }

    // Profile verification is the FIRST priority. An unverified / inactive
    // profile is never allowed through, even when access was admin-granted —
    // the access check only matters once the profile itself is verified.
    const profileVerified = status === "active";
    const hasPlatformAccess = paymentStatus === "active";

    if (profileVerified && hasPlatformAccess) {
      return null;
    }

    // Free tier: an active account with no subscription (never subscribed,
    // or the subscription ended) uses the app. Nothing is shown until the
    // plans screen is asked for.
    const freeAccount =
      profileVerified &&
      (paymentStatus === "no_subscription" || paymentStatus === "canceled");

    if (freeAccount && !upgradeOpen) {
      return null;
    }

    // =========================================
    // MESSAGE
    // =========================================

    let title = "Subscription Required";
    let message = "Select a subscription package to continue.";

    if (status === "inactive") {
      title = "Account Inactive";
      message = "Your account is currently inactive. Please contact support.";
    }

    if (paymentStatus === "past_due" && status === "active") {
      title = "Payment Required";
      message =
        "Your last payment did not go through. Please update your payment method to continue.";
    }

    if (paymentStatus === "canceled" && status === "active") {
      title = "Subscription Canceled";
      message = "Renew your subscription to continue.";
    }

    if (loading) {
      return (
        <div className="fixed inset-0 z-[13000] bg-black/70 flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-white" />
        </div>
      );
    }

    // =========================================
    // FIRST POPUP
    // =========================================

    if (!showPlans && !freeAccount) {
      return (
        <div className="fixed inset-0 z-[13000] bg-black/55 backdrop-blur-sm flex items-center justify-center px-4">
          <div className="w-full max-w-md border border-zinc-200 bg-white rounded-lg shadow-2xl p-7">
            <div className="flex items-start gap-4">
              <div className="h-11 w-11 rounded-md bg-red-50 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5 text-red-500" />
              </div>

              <div className="flex-1">
                <h2 className="text-[20px] font-semibold text-zinc-900">
                  {title}
                </h2>
                <p className="mt-1 text-sm text-zinc-500 leading-relaxed">
                  {message}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2">
              {(paymentStatus === "no_subscription" ||
                paymentStatus === "inactive") &&
                status === "active" && (
                  <Button
                    onClick={() => setShowPlans(true)}
                    className="h-11 rounded-md text-sm font-medium"
                  >
                    Proceed with Payment
                  </Button>
                )}

              {paymentStatus === "past_due" && status === "active" && (
                <Button
                  onClick={openBillingPortal}
                  className="h-11 rounded-md text-sm font-medium"
                >
                  <CreditCard className="h-4 w-4 mr-2" />
                  Update Payment Method
                </Button>
              )}

              {paymentStatus === "canceled" && status === "active" && (
                <Button
                  onClick={() => setShowPlans(true)}
                  className="h-11 rounded-md text-sm font-medium"
                >
                  Renew Subscription
                </Button>
              )}

              <Button
                variant="outline"
                className="h-11 rounded-md border-zinc-300"
                onClick={() => {
                  window.open(
                    "https://mail.google.com/mail/?view=cm&fs=1&to=support@auditprorx.com",
                    "_blank",
                  );
                }}
              >
                <Mail className="h-4 w-4 mr-2" />
                Contact Support
              </Button>
            </div>
          </div>
        </div>
      );
    }

    // =========================================
    // PLAN SELECTION SCREEN
    // =========================================

    // The trial line of a plan card. The server says whether checkout will
    // start with the automatic free trial: every pharmacy gets it once, with
    // no code. One that has had its trial sees no trial line. An older
    // server says nothing, and the card keeps its own text.
    const trialLine = (plan: { trial?: string }): string | null => {
      // An accepted referral code takes the trial's place at checkout.
      if (codeStatus?.valid && codeStatus.type === "referral")
        return "First month free";
      if (!freeTier) return plan.trial ?? null;
      if (!freeTier.trial_available || freeTier.limits.trial_days <= 0)
        return null;
      return `${freeTier.limits.trial_days}-day free trial included`;
    };

    // The checkout block under the plan cards.
    const trialDays = freeTier?.limits.trial_days ?? 0;
    // Checkout will start with the automatic trial (no code needed).
    const trialOffered = !!freeTier?.trial_available && trialDays > 0;
    // A code the server accepted takes the trial's place.
    const codeApplied = !!codeStatus?.valid && !!couponCode.trim();
    // The box is open when asked for, when there is no trial to show, and
    // while a code is in it (typed, from a referral link, or refused).
    const showCodeBox =
      codeOpen || !trialOffered || !!couponCode.trim() || !!codeStatus;
    const removeCode = () => {
      setCouponCode("");
      setCodeStatus(null);
      setCodeOpen(false);
    };

    const accentColor = "hsl(210 15% 60%)";
    const accentLight = "hsl(210 15% 80%)";
    const textLight = "hsl(0 0% 95%)";
    const textDark = "hsl(0 0% 5%)";
    const color262626 = "hsl(0 0% 15%)";
    const color0D0D0D = "hsl(0 0% 5%)";

    return (
      <div
        className="fixed inset-0 z-[13000] overflow-auto"
        style={{
          background: `linear-gradient(180deg, ${color0D0D0D} 0%, ${color262626} 50%, ${color0D0D0D} 100%)`,
        }}
      >
        <div className="relative min-h-screen py-10 px-4">
          {/* A free account can close this screen and keep using the app. */}
          {freeAccount && (
            <button
              type="button"
              onClick={closePlans}
              aria-label="Close"
              className="absolute right-5 top-5 z-30 flex h-10 w-10 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-300 transition-colors hover:border-zinc-500 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
          <div className="max-w-7xl mx-auto">
            {/* HEADER */}
            <div className="text-center mb-8">
              <span
                className="text-[11px] uppercase tracking-[0.22em] font-semibold"
                style={{ color: accentColor }}
              >
                Subscription Plans
              </span>

              <h2
                className="text-3xl md:text-4xl font-bold mt-3"
                style={{ color: textLight }}
              >
                Choose Your Subscription
              </h2>

              <p
                className="mt-2 text-sm max-w-lg mx-auto"
                style={{ color: "hsl(0 0% 72%)" }}
              >
                Unlock premium pharmacy audit workflows and platform access.
              </p>

              {/* Why the screen opened (a free limit was reached). */}
              {upgradeNote && (
                <p
                  className="mt-4 inline-flex max-w-xl items-center gap-2 rounded-full border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm"
                  style={{ color: textLight }}
                >
                  <Lock className="h-4 w-4 shrink-0" />
                  {upgradeNote}
                </p>
              )}
            </div>

            {/* THREE PLAN CARDS */}
            <div className="mt-14 grid items-stretch gap-6 md:grid-cols-3 max-w-8xl mx-auto">
              {plans.map((plan, idx) => {
                const active = selectedPlan === plan.id;

                return (
                  <div
                    key={plan.id}
                    onClick={() => selectPlan(plan.id)}
                    className={`relative flex cursor-pointer flex-col rounded-2xl border p-7 text-left animate-fadeInUp transition-all duration-300 ease-out ${
                      active
                        ? "border-zinc-600 bg-gradient-to-b from-zinc-900 to-black ring-1 ring-zinc-500/50 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.75)] hover:-translate-y-1 hover:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)]"
                        : "border-zinc-800 bg-zinc-900 hover:-translate-y-1 hover:border-zinc-600 hover:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.55)]"
                    }`}
                    style={{ animationDelay: `${0.1 + idx * 0.15}s` }}
                  >
                    {/* Premium Top Accent */}
                    <div
                      className={`absolute inset-x-0 top-0 h-px ${
                        active
                          ? "bg-gradient-to-r from-transparent via-zinc-300 to-transparent"
                          : "bg-gradient-to-r from-transparent via-zinc-700 to-transparent"
                      }`}
                    />

                    {/* Static "Most Popular" badge — absolute, so it never affects alignment */}
                    {plan.highlighted && (
                      <span className="absolute -top-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-zinc-300/20 bg-gradient-to-b from-zinc-100 to-zinc-300 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-black shadow-lg">
                        {(plan as any).badge ?? "Most Popular"}
                      </span>
                    )}

                    {/* Name */}
                    <div
                      className="flex items-center gap-2 animate-fadeInUp"
                      style={{ animationDelay: `${0.15 + idx * 0.15}s` }}
                    >
                      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400 transition-colors duration-300">
                        {plan.name}
                      </span>
                    </div>

                    {/* Price — explicit white so it stays readable on the dark card */}
                    <div
                      className="mt-5 flex items-baseline gap-1 animate-fadeInUp"
                      style={{ animationDelay: `${0.2 + idx * 0.15}s` }}
                    >
                      <span className="text-4xl font-semibold tracking-tight text-white">
                        {plan.price}
                      </span>
                      <span className="text-sm text-zinc-400">{plan.period}</span>
                    </div>

                    {/* Optional trial badge — only renders if the plan defines it */}
                    {trialLine(plan) && (
                      <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 px-3 py-1 text-[11px] font-semibold text-sky-300">
                        {trialLine(plan)}
                      </span>
                    )}

                    {/* Description — min-height reserves space so feature lists start at the same line */}
                    <p
                      className="mt-3 min-h-[40px] text-sm leading-relaxed text-zinc-400 animate-fadeInUp"
                      style={{ animationDelay: `${0.25 + idx * 0.15}s` }}
                    >
                      {plan.description}
                    </p>

                    {/* Optional value note — only renders if the plan defines it */}
                    {(plan as any).valueNote && (
                      <p className="mt-2 text-xs leading-relaxed text-emerald-300/80 italic">
                        {(plan as any).valueNote}
                      </p>
                    )}

                    {/* Features */}
                    <ul className="mt-6 space-y-3 text-sm">
                      {plan.features.map((feature, fIdx) => (
                        <li
                          key={feature}
                          className="flex items-start gap-2.5 animate-fadeInUp"
                          style={{
                            animationDelay: `${0.3 + fIdx * 0.05 + idx * 0.15}s`,
                          }}
                        >
                          <span
                            className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full transition-all duration-300 ${
                              active ? "bg-emerald-500/15" : "bg-zinc-800"
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          </span>
                          <span
                            className={
                              fIdx === 0
                                ? "font-semibold text-zinc-200 transition-colors duration-300"
                                : "text-zinc-300"
                            }
                          >
                            {feature}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {/* Button — mt-auto pins it to the bottom of every card, so all three align */}
                    <Button
                      type="button"
                      className={`${plan.price === "$399" ? "mt-6" : "mt-4"} w-full rounded-lg px-4 py-6 text-sm font-medium transition-all duration-300 animate-fadeInUp ${
                        active
                          ? "bg-gradient-to-b from-zinc-100 to-zinc-300 text-black shadow-md hover:from-white hover:to-zinc-200 hover:shadow-xl"
                          : "border border-zinc-700 bg-transparent text-zinc-100 hover:border-zinc-500 hover:bg-zinc-900/50"
                      }`}
                      style={{ animationDelay: `${0.6 + idx * 0.15}s` }}
                    >
                      {active ? "Selected Plan" : "Choose Plan"}
                    </Button>
                  </div>
                );
              })}
            </div>

            {/* CHECKOUT: what will be applied, the code box, the buttons.
                No card around it: the plan cards above are the cards. */}
            <div className="max-w-md mx-auto mt-10 flex flex-col gap-5">
              {/* Applied: a code the server accepted, or the automatic trial */}
              {codeApplied ? (
                <div
                  className="flex items-start gap-3 rounded-xl px-4 py-3.5"
                  style={{
                    background: "hsl(142 45% 45% / 0.08)",
                    border: "1px solid hsl(142 45% 45% / 0.28)",
                  }}
                >
                  <CheckCircle2
                    className="mt-0.5 h-[18px] w-[18px] flex-shrink-0"
                    style={{ color: "hsl(142 60% 55%)" }}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className="text-[14px] font-semibold leading-snug"
                      style={{ color: textLight }}
                    >
                      {codeStatus?.type === "referral"
                        ? "First month free applied"
                        : codeStatus?.message}
                    </p>
                    <p
                      className="mt-1 text-[12.5px] leading-snug"
                      style={{ color: "hsl(0 0% 62%)" }}
                    >
                      {codeStatus?.type === "referral"
                        ? "Referral code"
                        : "Code"}{" "}
                      <span
                        className="font-mono font-semibold tracking-wide"
                        style={{ color: "hsl(0 0% 85%)" }}
                      >
                        {couponCode.trim()}
                      </span>
                      {codeStatus?.type === "referral" && trialOffered
                        ? ` \u00b7 replaces the ${trialDays}-day free trial`
                        : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={removeCode}
                    className="flex-shrink-0 text-[12.5px] font-medium underline-offset-4 transition-colors hover:underline"
                    style={{ color: "hsl(0 0% 72%)" }}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                trialOffered && (
                  <div
                    className="flex items-start gap-3 rounded-xl px-4 py-3.5"
                    style={{
                      background: "hsl(142 45% 45% / 0.08)",
                      border: "1px solid hsl(142 45% 45% / 0.28)",
                    }}
                  >
                    <CheckCircle2
                      className="mt-0.5 h-[18px] w-[18px] flex-shrink-0"
                      style={{ color: "hsl(142 60% 55%)" }}
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className="text-[14px] font-semibold leading-snug"
                        style={{ color: textLight }}
                      >
                        {trialDays}-day free trial applied
                      </p>
                      <p
                        className="mt-1 text-[12.5px] leading-snug"
                        style={{ color: "hsl(0 0% 62%)" }}
                      >
                        $0 due today. No code needed.
                      </p>
                    </div>
                  </div>
                )
              )}

              {/* CODE BOX: a referral code, or a trial code */}
              {!codeApplied &&
                (showCodeBox ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="checkout-code"
                        className="text-[12.5px] font-medium"
                        style={{ color: "hsl(0 0% 72%)" }}
                      >
                        {trialOffered ? "Referral code" : "Have a code?"}
                      </label>
                      {trialOffered && (
                        <button
                          type="button"
                          onClick={removeCode}
                          className="text-[12.5px] font-medium underline-offset-4 transition-colors hover:underline"
                          style={{ color: "hsl(0 0% 62%)" }}
                        >
                          Keep the free trial
                        </button>
                      )}
                    </div>

                    <div
                      className="flex h-11 items-center rounded-lg pl-3.5 pr-1.5 transition-colors focus-within:border-zinc-400"
                      style={{
                        background: "hsl(0 0% 9%)",
                        border: `1px solid ${
                          codeStatus && !codeStatus.valid
                            ? "hsl(0 60% 50%)"
                            : "hsl(0 0% 24%)"
                        }`,
                      }}
                    >
                      <input
                        id="checkout-code"
                        autoFocus={codeOpen}
                        value={couponCode}
                        onChange={(e) => {
                          setCouponCode(e.target.value.toUpperCase());
                          setCodeStatus(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && couponCode.trim())
                            applyCode();
                        }}
                        placeholder="Enter code"
                        autoComplete="off"
                        spellCheck={false}
                        className="min-w-0 flex-1 bg-transparent font-mono text-sm tracking-wide outline-none placeholder:font-sans placeholder:tracking-normal placeholder:text-zinc-500"
                        style={{ color: textLight }}
                      />
                      <button
                        type="button"
                        onClick={() => applyCode()}
                        disabled={checkingCode || !couponCode.trim()}
                        className="flex h-8 min-w-[64px] items-center justify-center rounded-md px-3 text-[13px] font-semibold transition-opacity disabled:opacity-40"
                        style={{ background: textLight, color: textDark }}
                      >
                        {checkingCode ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          "Apply"
                        )}
                      </button>
                    </div>

                    {codeStatus && !codeStatus.valid ? (
                      <p
                        className="text-[12.5px] leading-snug"
                        style={{ color: "hsl(0 70% 62%)" }}
                      >
                        {codeStatus.message}
                      </p>
                    ) : (
                      trialOffered && (
                        <p
                          className="text-[12.5px] leading-snug"
                          style={{ color: "hsl(0 0% 52%)" }}
                        >
                          A referral code gives your first month free in
                          place of the {trialDays}-day trial.
                        </p>
                      )
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCodeOpen(true)}
                    className="-mt-2 self-start text-[13px] font-medium underline-offset-4 transition-colors hover:underline"
                    style={{ color: "hsl(0 0% 72%)" }}
                  >
                    Have a referral code? Use it instead
                  </button>
                ))}

              <div className="flex flex-col gap-3">
                {/* "canceled" is here too: "Renew Subscription" opens this
                    screen, and without it the customer had no button to
                    pay with. A failed payment (past_due) never comes here;
                    it goes to the billing page. */}
                {(paymentStatus === "no_subscription" ||
                  paymentStatus === "inactive" ||
                  paymentStatus === "canceled") &&
                  status === "active" && (
                    <Button
                      onClick={handleCheckout}
                      disabled={!selectedPlan}
                      className="h-11 rounded-lg text-sm font-semibold flex items-center gap-2"
                      style={{
                        background: `linear-gradient(135deg, ${textLight}, ${accentLight})`,
                        color: textDark,
                      }}
                    >
                      <CreditCard className="h-4 w-4" />
                      {selectedPlan ? "Continue to payment" : "Choose a plan to continue"}
                    </Button>
                  )}

                <div className="flex flex-col items-center justify-center gap-3 pt-1 sm:flex-row sm:gap-5">
                  <button
                    type="button"
                    className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium underline-offset-4 transition-colors hover:underline"
                    style={{ color: "hsl(0 0% 72%)" }}
                    onClick={() =>
                      freeAccount ? closePlans() : setShowPlans(false)
                    }
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {freeAccount ? "Continue with the free plan" : "Back"}
                  </button>
                  <span
                    className="hidden h-3.5 w-px sm:block"
                    style={{ background: "hsl(0 0% 24%)" }}
                  />
                  <button
                    type="button"
                    className="flex items-center gap-1.5 whitespace-nowrap text-[13px] font-medium underline-offset-4 transition-colors hover:underline"
                    style={{ color: "hsl(0 0% 72%)" }}
                    onClick={() => {
                      window.open(
                        "https://mail.google.com/mail/?view=cm&fs=1&to=support@auditprorx.com",
                        "_blank",
                      );
                    }}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Contact support
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const gate = renderGate();
  const state: GateState = gate === null ? "open" : loading ? "loading" : "locked";

  useEffect(() => {
    onGateChange?.(state);
  }, [state, onGateChange]);

  // Unmounting (public routes) must never leave the app inert.
  useEffect(() => () => onGateChange?.("open"), [onGateChange]);

  return gate;
}
