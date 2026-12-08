"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { trackEvent, newEventId, getMetaCookies, getGA4ClientId } from "@/lib/gtm";
import axios from "axios";
import { ArrowRight, Eye, EyeOff, Timer } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";

// A new code can be requested once per this many seconds. The server enforces
// it and sends the exact figure (resendAfter / retryAfter); this is only the
// fallback for the on-screen timer.
const RESEND_WAIT_SECONDS = 60;

// 75 → "1:15", 9 → "0:09"
const formatCountdown = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

// What the server sends when it refuses a request on purpose: a code check or
// resend, or a limit on login / sign-up / forgot password.
type ServerRefusal = {
  code?: string;
  message?: string;
  retryAfter?: number;
};

const readRefusal = (err: unknown): ServerRefusal =>
  axios.isAxiosError<ServerRefusal>(err) ? (err.response?.data ?? {}) : {};

// What to show when a request fails: the server's own message when it sent
// one ("User already exists", "Email not verified", ...). With no reply at
// all the server could not be reached. `fallback` is for a reply that
// carries no message.
const serverMessage = (err: unknown, fallback: string): string => {
  const message = readRefusal(err).message;
  if (typeof message === "string" && message.trim()) return message;
  if (axios.isAxiosError(err) && !err.response)
    return "Could not reach the server. Please check your connection and try again.";
  return fallback;
};

// The same rule the server checks, with the symbols it accepts.
const PASSWORD_RULE_TEXT =
  "Min 8 chars, 1 uppercase, 1 lowercase, 1 number & 1 special char (@$!%*?&#)";

// ─────────────────────────────────────────────────────────────
// Inner component — reads search params
// ─────────────────────────────────────────────────────────────
const AuthPageInner = () => {
  const router = useRouter();
  const searchParams = useSearchParams();

  // ── Read prefill params from admin dashboard redirect ──
  const prefillEmail = searchParams.get("email") || "";
  const prefillPassword = searchParams.get("password") || "";
  const isPrefilled = searchParams.get("prefill") === "true";

  const modeParam = searchParams.get("mode");

  // A referral link looks like …/auth?mode=signup&ref=REF-7KQ2M9. The code is
  // kept so the plan screen can show it in its "Have a code?" box after
  // sign-up (email or Google). It is cleared once a payment has gone through.
  const refParam = searchParams.get("ref");
  useEffect(() => {
    const code = (refParam || "").trim().toUpperCase();
    if (!/^[A-Z0-9-]{4,24}$/.test(code)) return;
    try {
      localStorage.setItem("referralCode", code);
    } catch {
      /* ignore */
    }
  }, [refParam]);

  const [isLogin, setIsLogin] = useState(modeParam !== "signup");
  const [showPassword, setShowPassword] = useState(isPrefilled); // show password if prefilled so admin can see it
  const [email, setEmail] = useState(prefillEmail);
  const [password, setPassword] = useState(prefillPassword);
  const [name, setName] = useState("");
  const [showOtp, setShowOtp] = useState(false);
  const [otp, setOtp] = useState("");
  const [forgot, setForgot] = useState(false);
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    otp: "",
    forgotEmail: "",
    general: "",
  });

  // Sign In and Sign Up share the same fields. Switching tab starts clean:
  // every field is emptied, the messages are cleared and the password is
  // hidden again. Clicking the tab that is already open changes nothing.
  const switchTab = (toLogin: boolean) => {
    if (toLogin === isLogin) return;
    setIsLogin(toLogin);
    setName("");
    setEmail("");
    setPhone("");
    setPassword("");
    setShowPassword(false);
    setNotice("");
    setErrors({
      name: "",
      email: "",
      phone: "",
      password: "",
      otp: "",
      forgotEmail: "",
      general: "",
    });
  };

  // Admin login only: proof that the password step was passed. The server
  // returns it with the code email and refuses the code step without it.
  const [otpToken, setOtpToken] = useState<string | null>(null);

  // A success message under the form (shown in green), e.g. after the reset
  // link was sent. Errors go in errors.general (shown in red).
  const [notice, setNotice] = useState("");

  // ── Resend timer ──
  // resendAt is the moment "Resend code" unlocks; `now` ticks while the code
  // screen is open so the countdown redraws.
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(0);
  const [resending, setResending] = useState(false);
  const resendIn = Math.max(0, Math.ceil((resendAt - now) / 1000));

  const startResendTimer = (seconds?: number) => {
    const wait =
      typeof seconds === "number" && seconds > 0
        ? seconds
        : RESEND_WAIT_SECONDS;
    const start = Date.now();
    setNow(start);
    setResendAt(start + wait * 1000);
  };

  useEffect(() => {
    if (!showOtp || !resendAt) return;
    // Driven by the clock, not by counting ticks, so it stays right when the
    // tab has been in the background.
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= resendAt) clearInterval(id);
    }, 250);
    return () => clearInterval(id);
  }, [showOtp, resendAt]);

  // Admin login: the code was cancelled or the login expired, so the password
  // step has to be done again. Back to the form, with the reason.
  const backToLogin = (message: string) => {
    setShowOtp(false);
    setOtp("");
    setOtpToken(null);
    setErrors((prev) => ({ ...prev, otp: "", general: message }));
  };

  const validatePassword = (password: string) => {
    const regex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])[A-Za-z\d@$!%*?&#]{8,}$/;
    return regex.test(password);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // RESET ERRORS FIRST
    setNotice("");
    setErrors({
      name: "",
      email: "",
      phone: "",
      password: "",
      otp: "",
      forgotEmail: "",
      general: "",
    });

    let newErrors: any = {};

    // FIELD VALIDATION
    if (!email) newErrors.email = "Email is required";
    if (!password) newErrors.password = "Password is required";

    if (!isLogin) {
      if (!name) newErrors.name = "Full name is required";

      if (password && !validatePassword(password)) {
        newErrors.password = PASSWORD_RULE_TEXT;
      }
    }

    // IF ERRORS → STOP
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // ================= LOGIN =================
    if (isLogin) {
      try {
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/login`,
          {
            email,
            password,
          },
        );

        localStorage.setItem("role", res?.data?.user?.role);

        if (res?.data?.requiresOtp) {
          // Admin: keep the password-step token for the code step.
          setOtpToken(res.data.otpToken ?? null);
          setOtp("");
          startResendTimer(res.data.resendAfter);
          setShowOtp(true);
          return;
        }

        localStorage.removeItem("pharmacyName");
        localStorage.removeItem("pharmacyNameFor");
        localStorage.setItem("accessToken", res?.data?.accessToken);
        localStorage.setItem("refreshToken", res?.data?.refreshToken);
        localStorage.setItem("userEmail", email);

        localStorage.setItem("userId", res?.data?.user?.id);

        localStorage.setItem("status", res?.data?.user?.status);
        window.dispatchEvent(new Event("storage"));
        trackEvent({ event: "login", method: "email" });

        window.location.href = "/Mainpage";

        // router.push("/Mainpage");
        // // small delay to ensure navigation completes
        // setTimeout(() => {
        //   window.location.reload();
        // }, 500);
      } catch (err) {
        console.error("Login failed:", err);

        setErrors((prev) => ({
          ...prev,
          general: serverMessage(err, "Invalid email or password"),
        }));
      }
    }

    // ================= REGISTER =================
    else {
      try {
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/register`,
          { name, email, phone, password },
        );

        localStorage.setItem("userId", res?.data?.user?.id);
        localStorage.setItem("userEmail", email); // ✅ ADD THIS LINE TOO
        localStorage.setItem("signupName", name);

        setOtp("");
        startResendTimer(res?.data?.resendAfter);
        setShowOtp(true);
        // setIsLogin(true);
      } catch (err) {
        console.error("Registration failed:", err);

        setErrors((prev) => ({
          ...prev,
          general: serverMessage(err, "Registration failed. Try again."),
        }));
      }
    }
  };

  const verifyOtp = async () => {
    // RESET OTP ERROR
    setErrors((prev) => ({ ...prev, otp: "", general: "" }));

    if (!otp || otp.length < 6) {
      setErrors((prev) => ({
        ...prev,
        otp: "Please enter a valid 6-digit OTP",
      }));
      return;
    }

    try {
      // isLogin true = came from admin login OTP, false = came from registration OTP
      const url = isLogin
        ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/admin/verify-otp`
        : `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/verify-otp`;

      // Pairs the browser sign_up event with the server-side Meta event.
      const eventId = newEventId();
      const res = await axios.post(url, {
        email,
        otp,
        eventId,
        clientId: getGA4ClientId(),
        ...getMetaCookies(),
        // Admin login: the password-step token the code step requires.
        // Sign-up: the password typed on the sign-up form. The server checks
        // it against the pending sign-up, so a code can only finish the
        // sign-up of the person who started it.
        ...(isLogin ? { otpToken } : { password }),
      });

      if (isLogin) {
        // Admin — store tokens and go to admin dashboard
        localStorage.setItem("adminAccessToken", res?.data?.accessToken);
        localStorage.setItem("adminRefreshToken", res?.data?.refreshToken);
        localStorage.setItem("userId", res?.data?.user?.id);
        router.push("/admin");
      } else {
        // ✅ User verified
        // Keep the plan picked on the pricing page (…/auth?mode=signup&plan=…)
        // so the plan screen can show it selected after sign-up.
        const planParam = searchParams.get("plan");
        if (planParam) localStorage.setItem("selectedPlan", planParam);

        // The code step signs the new user in (same tokens as a normal
        // login), so the rest of sign-up calls the API as that user. An older
        // backend sends no tokens; then nothing is stored and sign-up goes on
        // as before.
        if (res?.data?.accessToken && res?.data?.refreshToken) {
          localStorage.setItem("accessToken", res.data.accessToken);
          localStorage.setItem("refreshToken", res.data.refreshToken);
          localStorage.setItem("userEmail", email);
          if (res.data.user?.id) localStorage.setItem("userId", res.data.user.id);
          localStorage.setItem("role", res.data.user?.role ?? "user");
          localStorage.setItem("status", res.data.user?.status ?? "active");
        }
        toast(res?.data?.message);
        trackEvent({ event: "sign_up", method: "email", event_id: eventId });
        router.push("/info-page");

        // const userId = localStorage.getItem("userId");
        // // const email = localStorage.getItem("userEmail");

        // try {
        //   console.log("Creating Stripe checkout session for email:", email);
        //   const checkout = await createCheckoutSession(userId, email);

        //   // Optional UX
        //   toast("Redirecting to secure payment...");

        //   // 🔥 Redirect to Stripe (ONLY THIS)
        //   window.location.href = checkout.url;
        // } catch (err) {
        //   console.error("Stripe checkout failed:", err);
        //   toast("Something went wrong while redirecting to payment");
        // }
      }
    } catch (err) {
      console.error("OTP verification failed:", err);
      const refusal = readRefusal(err);
      const message = refusal.message || "Invalid or expired OTP";

      // Admin: 5 wrong codes, or the 10-minute login window is over.
      if (
        isLogin &&
        (refusal.code === "OTP_LOCKED" ||
          refusal.code === "ADMIN_LOGIN_EXPIRED")
      ) {
        backToLogin(message);
        return;
      }

      // Sign-up: this code cannot finish the sign-up any more (the sign-up
      // was started again with another password, or the account is already
      // verified). Back to the form, with the reason.
      if (
        !isLogin &&
        (refusal.code === "SIGNUP_MISMATCH" ||
          refusal.code === "ALREADY_VERIFIED" ||
          refusal.code === "ACCOUNT_NOT_FOUND")
      ) {
        backToLogin(message);
        return;
      }

      // e.g. "Incorrect code. 3 tries left." or
      // "Too many wrong codes. Please request a new code."
      setErrors((prev) => ({ ...prev, otp: message }));
      return;
    }
  };

  const resendOtp = async () => {
    // The button is disabled while the timer runs; this guards a double click.
    if (resending || resendIn > 0) return;

    setResending(true);
    setErrors((prev) => ({ ...prev, otp: "" }));

    try {
      const url = isLogin
        ? `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/admin/resend-otp`
        : `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/resend-otp`;

      const res = await axios.post(
        url,
        isLogin ? { email, otpToken } : { email },
      );
      toast(res?.data?.message);
      setOtp("");
      startResendTimer(res?.data?.resendAfter);
    } catch (err) {
      console.error("Failed to resend OTP:", err);
      const refusal = readRefusal(err);
      const message =
        refusal.message || "Could not send a new code. Please try again.";

      if (
        isLogin &&
        (refusal.code === "OTP_LOCKED" ||
          refusal.code === "ADMIN_LOGIN_EXPIRED")
      ) {
        backToLogin(message);
        return;
      }

      // Too early: the server says how many seconds are left, so the timer
      // picks up from there.
      if (typeof refusal.retryAfter === "number") {
        startResendTimer(refusal.retryAfter);
      }
      setErrors((prev) => ({ ...prev, otp: message }));
    } finally {
      setResending(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();

    setErrors((prev) => ({
      ...prev,
      forgotEmail: "",
      general: "",
    }));
    setNotice("");

    if (!email) {
      setErrors((prev) => ({
        ...prev,
        forgotEmail: "Email is required",
      }));
      return;
    }

    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/auth/forgot-password`,
        { email },
      );

      setNotice(res?.data?.message || "Reset link sent");
      setForgot(false); // Close the modal on success
    } catch (error: any) {
      console.error("Forgot password failed:", error.response || error);
      setErrors((prev) => ({
        ...prev,
        forgotEmail: serverMessage(error, "Failed to send reset link"),
      }));
    }
  };

  // ── OTP Screen ──
  if (showOtp) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background noise-bg relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(hsl(0 0% 50%) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 50%) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-accent/30 blur-[120px]" />

        <div className="relative z-10 w-full max-w-md px-6">
          <div className="text-center mb-10">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Verify your email
            </h1>
            <p className="text-muted-foreground text-sm mt-1.5">
              We sent a 6-digit code to{" "}
              <span className="text-foreground">{email}</span>
            </p>
          </div>

          <div className="bg-card rounded-2xl border border-border p-8 auth-glow">
            <div className="flex flex-col items-center space-y-6">
              <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                <InputOTPGroup>
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <InputOTPSlot
                      key={i}
                      index={i}
                      className="w-12 h-14 text-lg bg-secondary border-border text-foreground"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {errors.otp && (
                <p className="text-sm text-red-500 text-center">{errors.otp}</p>
              )}

              <Button
                onClick={verifyOtp}
                disabled={otp.length < 6}
                className="w-full h-12 bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all duration-200 group"
              >
                Verify Code
                <ArrowRight
                  size={16}
                  className="ml-2 group-hover:translate-x-0.5 transition-transform"
                />
              </Button>

              {/* Resend: locked while the timer runs (one new code per minute,
                  enforced by the server), clickable once it reaches 0:00. */}
              <div className="flex items-center justify-between w-full rounded-lg border border-border bg-secondary/40 px-4 py-3">
                {/* <button
                  type="button"
                  onClick={() => setShowOtp(false)}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors inline-flex items-center gap-1"
                >
                  <ArrowLeft size={14} />
                  Back
                </button> */}
                <div
                  role="timer"
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  <Timer size={16} className="shrink-0" />
                  {resendIn > 0 ? (
                    <span>
                      New code available in{" "}
                      <span className="font-mono tabular-nums font-semibold text-foreground">
                        {formatCountdown(resendIn)}
                      </span>
                    </span>
                  ) : (
                    <span>Didn&apos;t get the code?</span>
                  )}
                </div>
                <button
                  type="button"
                  className="text-sm font-medium text-foreground hover:underline transition-colors disabled:text-muted-foreground disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline"
                  onClick={resendOtp}
                  disabled={resendIn > 0 || resending}
                >
                  {resending ? "Sending..." : "Resend code"}
                </button>
              </div>
              {errors.general && (
                <p className="text-sm text-green-500 text-center">
                  {errors.general}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── Main Auth Page ──
  return (
    <div className="min-h-screen flex items-center justify-center bg-background noise-bg relative overflow-hidden py-12">
      <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(hsl(0 0% 50%) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 50%) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-accent/30 blur-[120px]" />

      <div className="relative z-10 w-full max-w-md px-6">
        {/* ── Admin prefill notice banner ── */}
        {isPrefilled && (
          <div
            style={{
              background: "#f0fdf4",
              border: "1px solid #bbf7d0",
              borderRadius: 10,
              padding: "10px 16px",
              marginBottom: 16,
              fontSize: 13,
              color: "#15803d",
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontFamily: "'Segoe UI', system-ui, sans-serif",
            }}
          >
            🔓 <strong>Admin View:</strong> Credentials pre-filled. Click Sign
            In to continue.
          </div>
        )}

        {/* Brand */}
        <div className="text-center mb-10">
          {/* h2, not h1: the crawlable h1 lives in the server component
              (page.tsx), since useSearchParams bails this tree to CSR. */}
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            {isLogin ? "Welcome back" : "Create account"}
          </h2>
          <p className="text-muted-foreground text-sm mt-1.5">
            {isLogin ? "Sign in to continue" : "Get started for free"}
          </p>
        </div>

        {/* Card */}
        <div className="bg-card rounded-2xl border border-border p-8 auth-glow">
          {/* Toggle */}
          <div className="flex bg-secondary rounded-lg p-1 mb-8">
            <button
              type="button"
              onClick={() => switchTab(true)}
              className={`flex-1 py-2.5 text-sm font-medium rounded-md transition-all duration-200 ${isLogin
                  ? "bg-accent text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
                }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchTab(false)}
              className={`flex-1 py-2.5 text-sm font-medium rounded-md transition-all duration-200 ${!isLogin
                  ? "bg-accent text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
                }`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm text-muted-foreground">
                  Full Name
                </Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-12 bg-input border-border text-foreground placeholder:text-muted-foreground focus:ring-1 focus:ring-ring"
                />
                {errors.name && (
                  <p className="text-xs text-red-500 mt-1">{errors.name}</p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm text-muted-foreground">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 bg-input border-border text-foreground placeholder:text-muted-foreground focus:ring-1 focus:ring-ring"
              />
              {errors.email && (
                <p className="text-xs text-red-500 mt-1">{errors.email}</p>
              )}
            </div>

            {!isLogin && (
              <div className="space-y-2">
                <Label
                  htmlFor="phone"
                  className="text-sm text-muted-foreground"
                >
                  Phone No.
                </Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="123-456-7890"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-12 bg-input border-border text-foreground placeholder:text-muted-foreground focus:ring-1 focus:ring-ring"
                />
                {errors.phone && (
                  <p className="text-xs text-red-500 mt-1">{errors.phone}</p>
                )}
              </div>
            )}

            <div className="space-y-0">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="password"
                  className="text-sm text-muted-foreground"
                >
                  Password
                </Label>
                {isLogin && (
                  <button
                    type="button"
                    onClick={() => setForgot(true)}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 bg-input border-border text-foreground placeholder:text-muted-foreground focus:ring-1 focus:ring-ring pr-14"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {/* {!isLogin && (
                <p className="text-[10px] text-blue-500 mt-1">
                  Password must be atleast 8 characters, 1 uppercase, 1 number,
                  and 1 symbol.
                </p>
              )} */}
              {errors.password && (
                <p className="text-xs text-red-500 mt-1">{errors.password}</p>
              )}
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all duration-200 group"
            >
              {isLogin ? "Sign In" : "Create Account"}
              <ArrowRight
                size={16}
                className="ml-2 group-hover:translate-x-0.5 transition-transform"
              />
            </Button>
            {errors.general && (
              <p className="text-sm text-red-500 text-center">
                {errors.general}
              </p>
            )}
            {notice && (
              <p className="text-sm text-green-500 text-center">{notice}</p>
            )}
          </form>

          {/* Divider */}
          {/* <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground uppercase tracking-wider">or</span>
            <div className="flex-1 h-px bg-border" />
          </div> */}

          {/* Google Login */}
          <div className="grid grid-cols-1 gap-3">
            {/* <Button
              type="button"
              variant="outline"
              className="h-12 bg-secondary border-border text-foreground hover:bg-accent transition-all"
            >
              <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"
                />
                <path
                  fill="currentColor"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="currentColor"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="currentColor"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Google
            </Button> */}
            {/* <Button
              type="button"
              variant="outline"
              className="h-12 bg-secondary border-border text-foreground hover:bg-accent transition-all"
            >
              <svg
                className="w-5 h-5 mr-2"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
              </svg>
              GitHub
            </Button> */}
            {/* <GoogleLogin
              theme="outline"
              size="large"
              shape="rectangular"
              width="100%"
              onSuccess={async (credentialResponse) => {
                try {
                  const res = await axios.post(
                    "https://api.auditprorx.com/auth/google",
                    {
                      credential: credentialResponse.credential,
                    },
                  );
                  console.log(res.data);
                  toast("Google login successful");

                  window.location.href = "/Mainpage";
                } catch (error) {
                  console.error("Google login failed", error);
                }
              }}
              onError={() => {
                console.log("Google Login Failed");
              }}
            /> */}

            {/* {isLogin && (
              <GoogleLogin
                theme="outline" size="large" shape="rectangular" width="100%"
                onSuccess={async (credentialResponse) => {
                  try {
                    const res = await axios.post(
                      "https://api.auditprorx.com/auth/google",
                      { credential: credentialResponse.credential },
                    );
                    localStorage.setItem("accessToken", res?.data?.token);
                    toast("Google login successful");
                    window.location.href = "/Mainpage";
                  } catch (error) {
                    console.error("Google login failed", error);
                    toast("Google login failed. Please register first.");
                  }
                }}
                onError={() => console.log("Google Login Failed")}
              />
            )} */}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-center text-xs text-muted-foreground mt-8 space-x-1 gap-2">
          {/* <Checkbox className="m-0" /> */}
          <span>
            By continuing, you agree to our{" "}
            <a
              href="/terms-of-service"
              className="text-foreground hover:underline"
            >
              Terms
            </a>{" "}
            and{" "}
            <a
              href="/privacy-policy"
              className="text-foreground hover:underline"
            >
              Privacy Policy
            </a>
          </span>
        </div>
      </div>

      {/* Forgot Password Dialog */}
      <Dialog open={forgot} onOpenChange={setForgot}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Password</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleForgot} className="space-y-5">
            <div className="space-y-2">
              <Label
                htmlFor="reset-email"
                className="text-sm text-muted-foreground"
              >
                Email
              </Label>
              <Input
                id="reset-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12 bg-input border-border text-foreground placeholder:text-muted-foreground focus:ring-1 focus:ring-ring"
              />
              {errors.forgotEmail && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.forgotEmail}
                </p>
              )}
            </div>
            <Button
              type="submit"
              disabled={!email}
              className="w-full h-12 bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-all duration-200 group"
            >
              Send Reset Link
              <ArrowRight
                size={16}
                className="ml-2 group-hover:translate-x-0.5 transition-transform"
              />
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// Wrap in Suspense — required for useSearchParams in Next.js
// ─────────────────────────────────────────────────────────────
const AuthPage = () => (
  <Suspense
    fallback={
      <div className="min-h-screen flex items-center justify-center">
        Loading...
      </div>
    }
  >
    <AuthPageInner />
  </Suspense>
);

export default AuthPage;
