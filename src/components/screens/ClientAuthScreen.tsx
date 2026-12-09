"use client";

import {
  useState,
  useEffect } from "react";
import Link from "next/link";
import { motion,
  AnimatePresence } from "framer-motion";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Phone,
  ArrowLeft,
  ArrowRight,
  Check,
  ShieldCheck,
  Leaf,
} from "lucide-react";
import { api, demoUser } from "@/lib/api";
import { signInWithSocialProvider, SocialProvider } from "@/lib/firebaseAuth";
import {
  evaluatePasswordStrength,
  generateStrongPassword,
  checkPasswordBreached,
} from "@/lib/passwordStrength";
import styles from "@/components/store/ClientAuth.module.css";

// High-resolution website authentic wellness photography
const slides = [
  {
    image: "/images/hero.jpg",
    title: "Welcome to the community",
    subtitle: "Login to explore",
  },
  {
    image: "/images/greens.jpg",
    title: "Nourish your everyday",
    subtitle: "Real food, personal care",
  },
  {
    image: "/images/calm.jpg",
    title: "Rest & Restorative Rhythm",
    subtitle: "A balanced space for mind & body",
  },
  {
    image: "/images/yoga.jpg",
    title: "Movement that feels good",
    subtitle: "Small steps at your own pace",
  },
];

interface ClientAuthProps {
  admin: boolean;
  form: Record<string, any>;
  update: (key: string, value: any) => void;
  busy: boolean;
  setBusy: (busy: boolean) => void;
  error: string;
  setError: (err: string) => void;
  sessionKey: string;
  setDemo: (demo: boolean) => void;
  setUser: (user: any) => void;
}

export default function ClientAuthScreen({
  admin,
  form,
  update,
  busy,
  setBusy,
  error,
  setError,
  sessionKey,
  setDemo,
  setUser,
}: ClientAuthProps) {
  // Mode: Sign In vs Sign Up vs Forgot Password
  const [authMode, setAuthMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [resetStep, setResetStep] = useState<"request" | "verify">("request");
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  // Tab within Sign In: Email vs Mobile Number
  const [activeTab, setActiveTab] = useState<"email" | "mobile">("email");

  // Form values
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [demoFilledToast, setDemoFilledToast] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const defaultEmail = admin ? "coach@chatheal.local" : "client@chatheal.local";
  const defaultPhone = "+91 98765 43210";
  const signupStrength = evaluatePasswordStrength(form.password || "");

  // Clear stale error/credentials cleanly on mode switches instead of auto-filling prior/demo user
  useEffect(() => {
    setError("");
  }, [authMode]);

  const handleLaunchDemo = () => {
    sessionStorage.setItem(sessionKey, "demo");
    setDemo(true);
    setUser(demoUser(admin));
    setError("");
  };

  const handleSuggestStrongPassword = () => {
    const generated = generateStrongPassword(16);
    update("password", generated);
    setShowPassword(true);
    setError("");
  };

  const handleSocialLogin = async (provider: SocialProvider) => {
    setBusy(true);
    setError("");
    setSuccessMsg("");
    try {
      const { idToken } = await signInWithSocialProvider(provider);
      const u = await api("/auth/social", "POST", { idToken, provider });
      sessionStorage.removeItem(sessionKey);
      setDemo(false);
      setUser(u);
    } catch (err: any) {
      const msg = String(err?.message || "Social sign-in failed.");
      if (msg.includes("auth/popup-closed-by-user")) {
        setError("Sign-in popup was closed before completing.");
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccessMsg("");
    try {
      const res = await api("/auth/forgot-password", "POST", {
        email: resetEmail.trim(),
      });
      setResetStep("verify");
      setSuccessMsg(
        res?.devCode
          ? `Reset code: ${res.devCode} (valid for 15 minutes)`
          : res?.message || "Reset code sent. Check your email or ask Coach Sujitha.",
      );
    } catch (err: any) {
      setError(err?.message || "Could not request password reset.");
    } finally {
      setBusy(false);
    }
  };

  const handleForgotConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSuccessMsg("");
    try {
      await api("/auth/reset-password", "POST", {
        email: resetEmail.trim(),
        code: resetCode.trim(),
        newPassword: resetNewPassword,
      });
      update("email", resetEmail.trim());
      update("password", "");
      setResetCode("");
      setResetNewPassword("");
      setResetStep("request");
      setAuthMode("signin");
      setSuccessMsg("Password updated! Sign in with your new password.");
    } catch (err: any) {
      setError(err?.message || "Could not reset password.");
    } finally {
      setBusy(false);
    }
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");

    const emailValue = (form.email || "").trim();
    const passwordValue = (form.password || "").trim();

    if (activeTab === "mobile") {
      setError("Please sign in with your coach-provided email and password. Mobile sign-in is not connected.");
      setBusy(false); return;
    }
    try {
      const payload = {
        email: emailValue,
        password: passwordValue,
      };

      const u = await api("/auth/login", "POST", payload);
      if ((u.role === "admin") !== admin) {
        await api("/auth/logout", "POST");
        throw new Error(
          "Please use the " +
            (admin ? "client" : "coach") +
            " portal for this account.",
        );
      }
      sessionStorage.removeItem(sessionKey);
      setDemo(false);
      update("email", "");
      update("password", "");
      setUser(u);
    } catch (err) {
      const msg = (err as Error).message || "";
      const isOffline = /failed to fetch|network|abort|timeout|load failed/i.test(
        msg,
      );
      if (isOffline) {
        setError(
          "Unable to reach login server right now. Please try again or enter the Demo Workspace.",
        );
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    const trimmedName = fullName.trim();
    const trimmedEmail = (form.email || "").trim().toLowerCase();
    const rawPassword = form.password || "";
    if (trimmedName.length < 2) {
      setError("Please enter your full name (at least 2 characters).");
      return;
    }
    const pwEval = evaluatePasswordStrength(rawPassword);
    if (!pwEval.isStrong) {
      setError(
        pwEval.isBlockedWeak
          ? "That password is too common and flagged by Chrome. Click 'Suggest Strong Password' or enter a unique 10+ char password."
          : "Use at least 10 characters with uppercase, lowercase, a number, and a special character (e.g. @, #, !).",
      );
      return;
    }

    setBusy(true);
    try {
      const breached = await checkPasswordBreached(rawPassword);
      if (breached) {
        setError(
          "This password was found in a known data breach and will trigger Chrome's warning. Click 'Suggest Strong Password' to generate a safe one.",
        );
        return;
      }
      const user = await api("/auth/register", "POST", {
        name: trimmedName,
        email: trimmedEmail,
        password: rawPassword,
      });
      if (user) {
        update("email", trimmedEmail);
        update("password", "");
        setAuthMode("signin");
        setActiveTab("email");
        setSuccessMsg("Account created! Please sign in with your email and password.");
      }
    } catch (err) {
      setError((err as Error)?.message || "Could not create account.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.authWrapper}>
      {/* 100vw x 100vh Full Screen Split Display - No Outer Borders/Margins */}
      <div className={styles.splitCard}>
        {/* ==========================================================
            LEFT SIDE (50% Width, 100% Height):
            ONLY ONE FULL-BLEED IMAGE with Floating Glass Pill
            ========================================================== */}
        <div className={styles.leftVisualCol}>
          <img
            src={slides[activeSlide].image}
            alt="Wellness community"
            className={styles.coverImage}
          />
          <div className={styles.imageOverlay} />

          {/* Floating Frosted Glass Card at Bottom */}
          <div className={styles.glassBottomPill}>
            <div className={styles.glassPillTitle}>
              {slides[activeSlide].title}
            </div>
            <div className={styles.glassPillSubtitle}>
              {slides[activeSlide].subtitle}
            </div>

            {/* Pagination Carousel Dots */}
            <div className={styles.dotsRow}>
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  className={`${styles.dotBtn} ${
                    idx === activeSlide ? styles.activeDotRing : ""
                  }`}
                  onClick={() => setActiveSlide(idx)}
                >
                  <span className={styles.dotInner} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ==========================================================
            RIGHT SIDE (50% Width, 100% Height):
            Pure White Minimalist Sign In / Sign Up Form
            ========================================================== */}
        <div className={styles.rightFormCol}>
          {/* Top Navigation Row: Return to Store */}
          <div className={styles.topBackBar}>
            <Link href="/" className={styles.returnStoreLink}>
              <ArrowLeft size={13} />
              <span>Return to Store</span>
            </Link>
          </div>

          <div className={styles.formContainer}>
            {/* Main Sign In / Sign Up Mode Pill Toggle */}
            <div className={styles.authModePill}>
              <button
                type="button"
                className={`${styles.modeBtn} ${
                  authMode === "signin" ? styles.modeBtnActive : ""
                }`}
                onClick={() => {
                  setAuthMode("signin");
                  setError("");
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                className={`${styles.modeBtn} ${
                  authMode === "signup" ? styles.modeBtnActive : ""
                }`}
                onClick={() => {
                  setAuthMode("signup");
                  update("email", "");
                  update("password", "");
                  setError("");
                  setSuccessMsg("");
                }}
              >
                Sign Up
              </button>
            </div>

            {/* Dynamic Heading based on Mode */}
            <div className={styles.headingGroup}>
              <h1 className={styles.headingTitle}>
                {authMode === "signin"
                  ? "Sign in to your account"
                  : "Create your account"}
              </h1>
              <p className={styles.headingSubtitle}>
                {authMode === "signin"
                  ? "View your meal plan, daily food diary, and health progress."
                  : "Join Chat Heal and start your personal health plan."}
              </p>
            </div>

            <AnimatePresence mode="wait">
              {authMode === "signin" ? (
                /* ==========================================================
                   MODE 1: SIGN IN (Matches Reference Image)
                   ========================================================== */
                <motion.div
                  key="signin-view"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className={styles.viewWrap}
                >
                  {/* Tabs: E-mail vs Mobile Number */}
                  <div className={styles.tabNav}>
                    <button
                      type="button"
                      className={`${styles.tabBtn} ${
                        activeTab === "email" ? styles.tabBtnActive : ""
                      }`}
                      onClick={() => {
                        setActiveTab("email");
                        setError("");
                      }}
                    >
                      E-mail
                    </button>
                    <button
                      type="button"
                      className={`${styles.tabBtn} ${
                        activeTab === "mobile" ? styles.tabBtnActive : ""
                      }`}
                      onClick={() => {
                        setActiveTab("mobile");
                        setError("");
                      }}
                    >
                      Mobile Number
                    </button>
                  </div>

                  {/* Sign In Form */}
                  <form onSubmit={handleSignInSubmit} className={styles.authForm}>
                    {activeTab === "email" ? (
                      /* E-mail Input */
                      <div className={styles.inputWrap}>
                        <Mail size={17} className={styles.inputIcon} />
                        <input
                          type="email"
                          autoComplete="username"
                          placeholder="Email"
                          value={form.email ?? ""}
                          onChange={(e) => update("email", e.target.value)}
                          className={styles.textInput}
                          required
                        />
                      </div>
                    ) : (
                      /* Mobile Number Input */
                      <div className={styles.inputWrap}>
                        <Phone size={17} className={styles.inputIcon} />
                        <input
                          type="tel"
                          autoComplete="tel"
                          placeholder={defaultPhone}
                          value={form.email ?? ""}
                          onChange={(e) => update("email", e.target.value)}
                          className={styles.textInput}
                          required
                        />
                      </div>
                    )}

                    {/* Password Input */}
                    <div className={styles.inputWrap}>
                      <Lock size={17} className={styles.inputIcon} />
                      <input
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Password"
                        value={form.password ?? ""}
                        onChange={(e) => update("password", e.target.value)}
                        className={styles.textInput}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className={styles.eyeBtn}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>

                    {/* Meta Row: Instant Demo Preview & Forgot Password */}
                    <div className={styles.metaRow}>
                      <button
                        type="button"
                        onClick={handleLaunchDemo}
                        className={styles.demoFillHint}
                      >
                        <Leaf size={11} />
                        <span>Try Demo Workspace</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setResetEmail((form.email || "").trim());
                          setResetStep("request");
                          setResetCode("");
                          setResetNewPassword("");
                          setSuccessMsg("");
                          setError("");
                          setAuthMode("forgot");
                        }}
                        className={styles.forgotLink}
                      >
                        Forgot password?
                      </button>
                    </div>

                    {/* Success / Error Alert */}
                    {successMsg && (
                      <p
                        className={styles.errorMsg}
                        style={{
                          background: "#ecfdf5",
                          borderColor: "#a7f3d0",
                          color: "#065f46",
                        }}
                      >
                        {successMsg}
                      </p>
                    )}
                    {error && <p className={styles.errorMsg}>{error}</p>}

                    {/* Continue Button */}
                    <button
                      type="submit"
                      disabled={busy}
                      className={styles.continueBtn}
                    >
                      {busy ? "Signing in…" : "Continue"}
                    </button>
                  </form>

                  {/* Sign In With Social Options */}
                  <div className={styles.socialSection}>
                    <span className={styles.socialLabel}>Sign in With</span>
                    <div className={styles.socialButtonsRow}>
                      {/* Facebook */}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSocialLogin("facebook")}
                        className={`${styles.socialBtn} ${styles.fbBtn}`}
                        title="Sign in with Facebook"
                        aria-label="Sign in with Facebook"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                        </svg>
                      </button>

                      {/* Google */}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSocialLogin("google")}
                        className={`${styles.socialBtn} ${styles.googleBtn}`}
                        title="Sign in with Google"
                        aria-label="Sign in with Google"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24">
                          <path
                            fill="#4285F4"
                            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.14z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.24v3.15C3.26 21.36 7.36 24 12 24z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.24C.45 8.16 0 9.98 0 12s.45 3.84 1.24 5.42l4.04-3.15z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.36 0 3.26 2.64 1.24 6.58l4.04 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                          />
                        </svg>
                      </button>

                      {/* Apple */}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSocialLogin("apple")}
                        className={`${styles.socialBtn} ${styles.appleBtn}`}
                        title="Sign in with Apple"
                        aria-label="Sign in with Apple"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.63-.78 1.06-1.85.94-2.93-.93.04-2.03.62-2.68 1.39-.58.67-.99 1.76-.85 2.81 1.04.08 2.07-.54 2.59-1.27z" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Switch to Sign Up */}
                  <div className={styles.bottomSignUp}>
                    <span>Dont have an account? </span>
                    <button
                      type="button"
                      onClick={() => setAuthMode("signup")}
                      className={styles.signUpBtn}
                    >
                      Sign up
                    </button>
                  </div>
                </motion.div>
              ) : authMode === "forgot" ? (
                <motion.div
                  key="forgot-view"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className={styles.viewWrap}
                >
                  <div style={{ marginBottom: "10px" }}>
                    <h2 style={{ margin: 0, fontSize: "20px", color: "#0f2b25" }}>
                      Reset your password
                    </h2>
                    <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748b" }}>
                      {resetStep === "request"
                        ? "Enter your registered email to receive a 6-digit reset code."
                        : `Enter the 6-digit code and your new password for ${resetEmail}.`}
                    </p>
                  </div>

                  {resetStep === "request" ? (
                    <form onSubmit={handleForgotRequest} className={styles.authForm}>
                      <div className={styles.inputWrap}>
                        <Mail size={17} className={styles.inputIcon} />
                        <input
                          type="email"
                          placeholder="Registered email address"
                          value={resetEmail}
                          onChange={(e) => setResetEmail(e.target.value)}
                          className={styles.textInput}
                          required
                        />
                      </div>

                      {successMsg && (
                        <p
                          className={styles.errorMsg}
                          style={{
                            background: "#ecfdf5",
                            borderColor: "#a7f3d0",
                            color: "#065f46",
                          }}
                        >
                          {successMsg}
                        </p>
                      )}
                      {error && <p className={styles.errorMsg}>{error}</p>}

                      <button
                        type="submit"
                        disabled={busy}
                        className={styles.continueBtn}
                      >
                        {busy ? "Sending code…" : "Send Reset Code"}
                      </button>
                    </form>
                  ) : (
                    <form onSubmit={handleForgotConfirm} className={styles.authForm}>
                      <div className={styles.inputWrap}>
                        <ShieldCheck size={17} className={styles.inputIcon} />
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="6-digit reset code"
                          value={resetCode}
                          onChange={(e) => setResetCode(e.target.value)}
                          className={styles.textInput}
                          required
                        />
                      </div>
                      <div className={styles.inputWrap}>
                        <Lock size={17} className={styles.inputIcon} />
                        <input
                          type={showResetPassword ? "text" : "password"}
                          placeholder="New strong password (10+ chars)"
                          value={resetNewPassword}
                          onChange={(e) => setResetNewPassword(e.target.value)}
                          className={styles.textInput}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowResetPassword(!showResetPassword)}
                          className={styles.eyeBtn}
                          aria-label={showResetPassword ? "Hide password" : "Show password"}
                        >
                          {showResetPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>

                      {successMsg && (
                        <p
                          className={styles.errorMsg}
                          style={{
                            background: "#ecfdf5",
                            borderColor: "#a7f3d0",
                            color: "#065f46",
                          }}
                        >
                          {successMsg}
                        </p>
                      )}
                      {error && <p className={styles.errorMsg}>{error}</p>}

                      <button
                        type="submit"
                        disabled={busy}
                        className={styles.continueBtn}
                      >
                        {busy ? "Updating…" : "Update Password"}
                      </button>
                    </form>
                  )}

                  <div className={styles.bottomSignUp}>
                    <span>Remember your password? </span>
                    <button
                      type="button"
                      onClick={() => {
                        setError("");
                        setSuccessMsg("");
                        setAuthMode("signin");
                      }}
                      className={styles.signUpBtn}
                    >
                      Back to Sign in
                    </button>
                  </div>
                </motion.div>
              ) : (
                /* ==========================================================
                   MODE 2: SIGN UP (With Dynamic Payment Form / Plan Selector)
                   ========================================================== */
                <motion.div
                  key="signup-view"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className={styles.viewWrap}
                >
                  {/* Sign Up Form */}
                  <form onSubmit={handleSignUpSubmit} className={styles.authForm}>
                    {/* Full Name */}
                    <div className={styles.inputWrap}>
                      <User size={17} className={styles.inputIcon} />
                      <input
                        type="text"
                        autoComplete="name"
                        placeholder="Your Full Name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className={styles.textInput}
                        required
                      />
                    </div>

                    {/* Email */}
                    <div className={styles.inputWrap}>
                      <Mail size={17} className={styles.inputIcon} />
                      <input
                        type="email"
                        autoComplete="email"
                        placeholder="Email Address"
                        value={form.email ?? ""}
                        onChange={(e) => update("email", e.target.value)}
                        className={styles.textInput}
                        required
                      />
                    </div>

                    {/* Password */}
                    <div className={styles.inputWrap}>
                      <Lock size={17} className={styles.inputIcon} />
                      <input
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Create Strong Password (10+ chars)"
                        value={form.password ?? ""}
                        onChange={(e) => update("password", e.target.value)}
                        className={styles.textInput}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className={styles.eyeBtn}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, margin: "-2px 0 8px" }}>
                      <button
                        type="button"
                        onClick={handleSuggestStrongPassword}
                        className={styles.demoFillHint}
                      >
                        <Leaf size={11} />
                        <span>Suggest Strong Password</span>
                      </button>
                      {form.password && (
                        <span style={{ fontSize: 11.5, fontWeight: 700, color: signupStrength.color }}>
                          {signupStrength.isBlockedWeak ? "Weak / Breached" : signupStrength.label}
                        </span>
                      )}
                    </div>

                    {form.password && (
                      <div style={{ height: 5, borderRadius: 999, background: "#e2e8f0", overflow: "hidden", marginBottom: 8 }}>
                        <div
                          style={{
                            width: `${(signupStrength.score / 5) * 100}%`,
                            height: "100%",
                            background: signupStrength.color,
                            transition: "width 0.2s ease",
                          }}
                        />
                      </div>
                    )}

                    {/* Error Alert */}
                    {error && <p className={styles.errorMsg}>{error}</p>}

                    {/* Action Button */}
                    <button
                      type="submit"
                      disabled={busy}
                      className={styles.continueBtn}
                    >
                      {busy ? (
                        "Creating account…"
                      ) : (
                        <>
                          <span>Create Account</span>
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  </form>

                  {/* Trust Guarantee Note */}
                  <div className={styles.trustStrip}>
                    <ShieldCheck size={13} className={styles.trustIcon} />
                    <span>256-Bit SSL Encrypted • Dedicated Care • Cancel anytime</span>
                  </div>

                  {/* Switch to Sign In */}
                  <div className={styles.bottomSignUp}>
                    <span>Already have an account? </span>
                    <button
                      type="button"
                      onClick={() => setAuthMode("signin")}
                      className={styles.signUpBtn}
                    >
                      Sign in
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
