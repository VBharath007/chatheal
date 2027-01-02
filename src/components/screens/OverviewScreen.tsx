"use client";

import {
  useRef,
  useState,
  useEffect } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ClipboardCheck,
  Droplets,
  Flame,
  Leaf,
  Minus,
  Plus,
  RotateCcw,
  Scale,
  ShieldCheck,
  Utensils,
  Video,
  Zap,
  Sun,
} from "lucide-react";

import { usePortal } from "../portal-context";
import CoachAssessmentCard from "./CoachAssessmentCard";
import { Chart } from "../ui";
import { clearLegacyAssessmentCache, loadUserAssessment, api } from "@/lib/api";
import {
  FadeUp,
  StaggerWrap,
  StaggerItem,
  AnimatedCard,
  AnimatedButton,
  PageTransition,
  ProgressBar,
  CountUp,
  FloatingBadge,
  HeroText,
  motion,
} from "../motion";

const fmt = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
const number = (n: number) => Math.round(n || 0).toLocaleString("en-IN");

export default function OverviewScreen() {
  const {
    demo,
    section,
    content,
    progress,
    appointments,
    open,
    total,
    goal,
    nutrients,
    cards,
    user,
  } = usePortal();

  const nextAppointment = appointments.find((a) => a.status === "confirmed");

  const [waterMl, setWaterMl] = useState<number>(0);
  const [waterGoalMl, setWaterGoalMl] = useState<number>(2500);
  const [waterFeedback, setWaterFeedback] = useState<string>("");
  const [weightInput, setWeightInput] = useState<string>("");
  const [todayWeightKg, setTodayWeightKg] = useState<number | null>(null);
  const [latestWeightKg, setLatestWeightKg] = useState<number | null>(null);
  const [weightDeltaKg, setWeightDeltaKg] = useState<number | null>(null);
  const [weightNeedsReminder, setWeightNeedsReminder] = useState<boolean>(false);
  const [weightLoaded, setWeightLoaded] = useState<boolean>(false);
  const [weightSaving, setWeightSaving] = useState<boolean>(false);
  const [weightFeedback, setWeightFeedback] = useState<string>("");
  const weightInputRef = useRef<HTMLInputElement | null>(null);
  const [hasAssessment, setHasAssessment] = useState<boolean>(false);
  const [assessment, setAssessment] = useState<any>(null);

  const waterStorageKey = (uid?: string) => {
    const todayKey = new Date().toISOString().slice(0, 10);
    return uid ? `chatheal-water-${uid}-${todayKey}` : "";
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    clearLegacyAssessmentCache();
    setHasAssessment(false);
    setAssessment(null);
    setWaterMl(0);

    if (!user?.id) return;

    const wKey = waterStorageKey(user.id);
    if (wKey) {
      const saved = localStorage.getItem(wKey);
      if (saved !== null) {
        const parsedWater = parseInt(saved, 10);
        if (!Number.isNaN(parsedWater)) setWaterMl(parsedWater);
      }
    }

    let active = true;
    if (!demo) {
      api("/diet/today")
        .then((res) => {
          if (active && res?.water_target_ml) {
            setWaterGoalMl(Number(res.water_target_ml) || 2500);
          }
        })
        .catch(() => {});
      api("/diet/care/hydration")
        .then((res) => {
          if (!active || res?.water_ml == null) return;
          const serverMl = Number(res.water_ml);
          if (!Number.isNaN(serverMl) && serverMl > 0) {
            setWaterMl(serverMl);
            if (wKey) localStorage.setItem(wKey, String(serverMl));
          }
        })
        .catch(() => {});
      api("/diet/care/weights")
        .then((res) => {
          if (!active || !res) return;
          setTodayWeightKg(res.today_weight_kg ?? null);
          setLatestWeightKg(res.latest_weight_kg ?? null);
          setWeightDeltaKg(res.delta_kg ?? null);
          setWeightNeedsReminder(Boolean(res.needs_reminder));
          setWeightInput(
            res.today_weight_kg != null
              ? String(res.today_weight_kg)
              : res.latest_weight_kg != null
                ? String(res.latest_weight_kg)
                : "",
          );
          setWeightLoaded(true);
          window.dispatchEvent(new CustomEvent("chatheal-notifications-refresh"));
        })
        .catch(() => {
          if (active) setWeightLoaded(true);
        });
    } else {
      const todayIST = new Date().toLocaleDateString("en-CA", {
        timeZone: "Asia/Kolkata",
      });
      const localW = localStorage.getItem(`chatheal-weight-${user.id}-${todayIST}`);
      if (localW) {
        const parsed = Number(localW);
        setTodayWeightKg(parsed);
        setLatestWeightKg(parsed);
        setWeightInput(String(parsed));
        setWeightNeedsReminder(false);
      } else {
        setWeightNeedsReminder(true);
      }
      setWeightLoaded(true);
    }
    const syncAssessment = () => {
      loadUserAssessment(user.id, demo).then((parsed) => {
        if (!active) return;
        if (parsed && (parsed.fullName || parsed.weightKg || parsed.dietType || parsed.mainGoal)) {
          setHasAssessment(true);
          setAssessment(parsed);
        } else {
          setHasAssessment(false);
          setAssessment(null);
        }
      });
    };

    syncAssessment();
    window.addEventListener("chatheal-assessment-linked", syncAssessment);
    return () => {
      active = false;
      window.removeEventListener("chatheal-assessment-linked", syncAssessment);
    };
  }, [user?.id, demo]);

  const syncHydrationToBackend = (ml: number) => {
    if (demo) return;
    const todayIST = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });
    api("/diet/care/hydration", "PUT", { date: todayIST, ml }).catch(() => {});
  };

  const addWater = (amount: number = 250) => {
    const maxWater = Math.max(4000, waterGoalMl + 1000);
    setWaterMl((prev) => {
      const next = Math.max(0, Math.min(maxWater, prev + amount));
      const wKey = waterStorageKey(user?.id);
      if (typeof window !== "undefined" && wKey) {
        localStorage.setItem(wKey, String(next));
      }
      syncHydrationToBackend(next);
      return next;
    });
    setWaterFeedback(amount > 0 ? `+${amount} ml added!` : `${amount} ml`);
  };

  useEffect(() => {
    if (!waterFeedback) return;
    const t = window.setTimeout(() => setWaterFeedback(""), 1400);
    return () => window.clearTimeout(t);
  }, [waterFeedback]);

  useEffect(() => {
    if (!weightFeedback) return;
    const t = window.setTimeout(() => setWeightFeedback(""), 2400);
    return () => window.clearTimeout(t);
  }, [weightFeedback]);

  const saveTodayWeight = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const num = Number(weightInput);
    if (!Number.isFinite(num) || num < 15 || num > 400) {
      setWeightFeedback("Enter valid kg (15–400)");
      return;
    }
    const todayIST = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });
    const rounded = Math.round(num * 100) / 100;
    if (demo) {
      setTodayWeightKg(rounded);
      setLatestWeightKg(rounded);
      setWeightNeedsReminder(false);
      setWeightFeedback(`Saved ${rounded} kg`);
      if (user?.id && typeof window !== "undefined") {
        localStorage.setItem(`chatheal-weight-${user.id}-${todayIST}`, String(rounded));
      }
      return;
    }
    setWeightSaving(true);
    try {
      const res = await api("/diet/care/weights", "PUT", {
        date: todayIST,
        weight_kg: rounded,
      });
      setTodayWeightKg(res?.today_weight_kg ?? rounded);
      setLatestWeightKg(res?.latest_weight_kg ?? rounded);
      setWeightDeltaKg(res?.delta_kg ?? null);
      setWeightNeedsReminder(Boolean(res?.needs_reminder));
      setWeightFeedback(`Saved ${res?.today_weight_kg ?? rounded} kg!`);
      window.dispatchEvent(new CustomEvent("chatheal-notifications-refresh"));
    } catch {
      setWeightFeedback("Could not save weight");
    } finally {
      setWeightSaving(false);
    }
  };

  const resetWater = () => {
    setWaterMl(0);
    setWaterFeedback("Reset to 0 ml");
    const wKey = waterStorageKey(user?.id);
    if (typeof window !== "undefined" && wKey) {
      localStorage.setItem(wKey, "0");
    }
    syncHydrationToBackend(0);
  };

  const targetGoal = goal || 2000;
  const calorieRatio = Math.min(1, total / targetGoal);
  const waterRatio = Math.min(1, waterMl / (waterGoalMl || 2500));
  const vitalityScore = Math.round(calorieRatio * 55 + waterRatio * 45);

  const hour = new Date().getHours();
  const timeGreeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const [todayLeave, setTodayLeave] = useState<{ date: string; message: string } | null>(null);

  useEffect(() => {
    const todayIST = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });
    api("/coach-leaves")
      .then((res) => {
        if (Array.isArray(res)) {
          const match = res.find((l: { date: string }) => l.date === todayIST);
          setTodayLeave(match || null);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <>
      {section === "overview" && (
        <PageTransition>
          <div className="overview-container">
            {todayLeave && (
              <div
                role="status"
                style={{
                  marginBottom: "18px",
                  padding: "14px 18px",
                  borderRadius: "16px",
                  background: "linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)",
                  border: "1px solid #fcd34d",
                  color: "#92400e",
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  fontSize: "13.5px",
                  fontWeight: 600,
                }}
              >
                <CalendarDays size={18} style={{ flexShrink: 0 }} />
                <span>
                  <strong>Coach Leave Today ({todayLeave.date}):</strong> {todayLeave.message}
                </span>
              </div>
            )}

            {weightLoaded && weightNeedsReminder && (
              <div className="weight-reminder-banner" role="alert">
                <AlertCircle size={18} style={{ flexShrink: 0 }} />
                <span>
                  <strong>Daily Weight Alert:</strong> You haven&apos;t updated today&apos;s weight yet. Update it below so your coach can track your daily progress.
                </span>
                <button
                  type="button"
                  className="weight-reminder-focus-btn"
                  onClick={() => weightInputRef.current?.focus()}
                >
                  Update Now
                </button>
              </div>
            )}
            {/* =========================================================
                1. EXECUTIVE SANCTUARY LOUNGE HERO
                ========================================================= */}
            <motion.section
              className="sanctuary-hero"
              initial={{ opacity: 0, y: 32, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="sanctuary-hero-glow" />

              {/* Header badges */}
              <motion.div
                className="sanctuary-hero-header"
                initial={{ opacity: 0, y: -14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.18 }}
              >
                <FloatingBadge className="sanctuary-badge">
                  <span className="sanctuary-badge-dot" />
                  <span>YOUR PERSONAL WELLNESS SPACE</span>
                </FloatingBadge>
                <FloatingBadge className="sanctuary-sync-badge">
                  <span className="sync-pulse" />
                  <span>Your daily overview</span>
                </FloatingBadge>
              </motion.div>

              <div className="sanctuary-hero-body">
                <div className="sanctuary-hero-text">
                  <HeroText as="span" delay={0.22} className="sanctuary-eyebrow">
                    {assessment?.mainGoal ? `TARGET: ${String(assessment.mainGoal).toUpperCase()}` : "A LITTLE CARE, EVERY DAY"}
                  </HeroText>

                  <HeroText as="h2" delay={0.3}>
                    {timeGreeting}, <em>{user?.name || assessment?.fullName || "Member"}.</em>
                  </HeroText>

                  <HeroText as="p" delay={0.38}>
                    Your meals, daily habits and personal check-ins, together in one thoughtful space.
                  </HeroText>

                  {/* Quick Action Dock */}
                  <StaggerWrap className="sanctuary-actions" style={{ marginTop: "24px" }}>
                    <StaggerItem variant="pop">
                      <motion.div
                        whileHover={{ y: -2, scale: 1.02 }}
                        whileTap={{ scale: 0.96 }}
                      >
                        <Link href="/diet" className="btn-sanctuary primary">
                          <Utensils size={15} />
                          <span>My Diet Plan</span>
                        </Link>
                      </motion.div>
                    </StaggerItem>

                    <StaggerItem variant="pop">
                      <div className="water-stepper-pill" title="Tap + to add 1 glass of water (250 ml)">
                        {waterFeedback && (
                          <span className="water-pop-toast" role="status">
                            {waterFeedback}
                          </span>
                        )}
                        <button
                          type="button"
                          className="water-minus-btn"
                          onClick={() => addWater(-250)}
                          disabled={waterMl <= 0}
                          aria-label="Remove 1 glass of water (250 ml)"
                          title="Undo 250 ml"
                        >
                          <Minus size={15} strokeWidth={2.6} />
                        </button>
                        <span className="water-divider" aria-hidden="true" />
                        <button
                          type="button"
                          className="water-add-trigger"
                          onClick={() => addWater(250)}
                        >
                          <svg
                            width="26"
                            height="30"
                            viewBox="0 0 28 32"
                            fill="none"
                            aria-hidden="true"
                            className="water-drop-svg"
                          >
                            <defs>
                              <linearGradient id="waterDropGrad" x1="8" y1="2" x2="20" y2="23" gradientUnits="userSpaceOnUse">
                                <stop offset="0%" stopColor="#38bdf8" />
                                <stop offset="55%" stopColor="#0284c7" />
                                <stop offset="100%" stopColor="#0369a1" />
                              </linearGradient>
                              <linearGradient id="waterWaveGrad" x1="3" y1="26" x2="25" y2="29" gradientUnits="userSpaceOnUse">
                                <stop offset="0%" stopColor="#38bdf8" />
                                <stop offset="100%" stopColor="#0ea5e9" />
                              </linearGradient>
                            </defs>
                            <path
                              d="M14 2.5C14 2.5 6.5 11.4 6.5 16.5C6.5 20.64 9.86 24 14 24C18.14 24 21.5 20.64 21.5 16.5C21.5 11.4 14 2.5 14 2.5Z"
                              fill="url(#waterDropGrad)"
                            />
                            <path
                              d="M10.5 14.2C9.8 15.8 9.9 17.8 10.9 19.2"
                              stroke="rgba(255,255,255,0.75)"
                              strokeWidth="1.6"
                              strokeLinecap="round"
                            />
                            <path
                              d="M3.5 27.2C6.8 25 9.8 25.2 13.8 27.2C17.8 29.2 21.2 29 24.5 26.8C21.5 29.8 17.8 30.6 13.6 28.6C9.6 26.8 6.5 26.6 3.5 27.2Z"
                              fill="url(#waterWaveGrad)"
                            />
                          </svg>
                          <span className="water-center-stack">
                            <span className="water-title-row">
                              <strong>Add Water</strong> <span>(Hydration)</span>
                            </span>
                            <span className="water-live-count">
                              {number(waterMl)} ml
                            </span>
                          </span>
                        </button>
                        <span className="water-divider" aria-hidden="true" />
                        <button
                          type="button"
                          className="water-plus-btn"
                          onClick={() => addWater(250)}
                          aria-label="Add 1 glass of water (250 ml)"
                          title="Add 250 ml"
                        >
                          <Plus size={16} strokeWidth={2.7} />
                        </button>
                      </div>
                    </StaggerItem>

                    <StaggerItem variant="pop">
                      <form
                        className={`weight-tracker-pill${todayWeightKg != null ? " is-logged" : ""}`}
                        onSubmit={(e) => void saveTodayWeight(e)}
                        title="Log today's weight in kg"
                      >
                        {weightFeedback && (
                          <span className="water-pop-toast" role="status">
                            {weightFeedback}
                          </span>
                        )}
                        <span className="weight-pill-icon" aria-hidden="true">
                          <Scale size={16} />
                        </span>
                        <span className="weight-pill-meta">
                          <span className="weight-pill-title">
                            Daily Weight
                            {todayWeightKg != null ? (
                              <span className="weight-pill-status done">
                                <Check size={10} /> Today
                              </span>
                            ) : (
                              <span className="weight-pill-status pending">Due</span>
                            )}
                          </span>
                          <span className="weight-pill-sub">
                            {todayWeightKg != null
                              ? `${todayWeightKg} kg${weightDeltaKg != null && weightDeltaKg !== 0 ? ` (${weightDeltaKg > 0 ? `+${weightDeltaKg}` : weightDeltaKg} kg)` : ""}`
                              : latestWeightKg != null
                                ? `Last: ${latestWeightKg} kg`
                                : "Enter today (kg)"}
                          </span>
                        </span>
                        <input
                          ref={weightInputRef}
                          type="number"
                          step="0.1"
                          min="15"
                          max="400"
                          aria-label="Today's weight in kg"
                          placeholder="kg"
                          value={weightInput}
                          onChange={(e) => setWeightInput(e.target.value)}
                          className="weight-pill-input"
                        />
                        <button
                          type="submit"
                          disabled={weightSaving || !weightInput}
                          className="weight-pill-save-btn"
                        >
                          {weightSaving ? "…" : todayWeightKg != null ? "Update" : "Save"}
                        </button>
                      </form>
                    </StaggerItem>

                    <StaggerItem variant="pop">
                      <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.96 }}>
                        <Link href="/appointments" className="btn-sanctuary secondary">
                          <CalendarDays size={15} />
                          <span>Book Appointment</span>
                        </Link>
                      </motion.div>
                    </StaggerItem>
                    <StaggerItem variant="pop">
                      <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.96 }}>
                        <Link href={hasAssessment ? "/health-assessment" : "/assessment?returnTo=/wellness"} className="btn-sanctuary secondary" style={{ borderColor: "#24704d", color: "#24704d", background: "#f0f7f1" }}>
                          <ClipboardCheck size={15} />
                          <span>{hasAssessment ? "My Health Form" : "Fill Health Form"}</span>
                        </Link>
                      </motion.div>
                    </StaggerItem>
                    <StaggerItem variant="pop">
                      <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.96 }}>
                        <Link href="/discover" className="btn-sanctuary glass">
                          <span>Recipes &amp; Guides</span>
                        </Link>
                      </motion.div>
                    </StaggerItem>
                  </StaggerWrap>
                </div>

                {/* Vitality Score Gauge Dock */}
                <motion.div
                  className="sanctuary-vitality-dock"
                  initial={{ opacity: 0, x: 28, scale: 0.94 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  transition={{ duration: 0.6, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="vitality-gauge">
                    <motion.div
                      className="vitality-ring"
                      style={
                        {
                          "--score-deg": `${Math.round((vitalityScore / 100) * 360)}deg`,
                        } as React.CSSProperties
                      }
                      initial={{ rotate: -90, opacity: 0 }}
                      animate={{ rotate: 0, opacity: 1 }}
                      transition={{ duration: 0.8, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <div className="vitality-ring-inner">
                        <motion.span
                          className="vitality-val"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          transition={{ type: "spring", stiffness: 380, damping: 24, delay: 0.7 }}
                        >
                          {vitalityScore}%
                        </motion.span>
                        <span className="vitality-lbl">Today&apos;s Score</span>
                      </div>
                    </motion.div>
                  </div>

                  <StaggerWrap className="vitality-stats-list" slow>
                    {[
                      {
                        icon: Flame,
                        theme: "amber",
                        label: `${number(total)} / ${number(targetGoal)} kcal`,
                        sub: "Daily Calories",
                        badge: `${Math.min(100, Math.round((total / targetGoal) * 100))}%`,
                      },
                      {
                        icon: Droplets,
                        theme: "cyan",
                        label: `${number(waterMl)} / ${number(waterGoalMl)} ml`,
                        sub: "Water Drunk Today",
                        badge: `${Math.min(100, Math.round((waterMl / (waterGoalMl || 2500)) * 100))}%`,
                      },
                      {
                        icon: Zap,
                        theme: "emerald",
                        label: (() => {
                          const loggedDays = progress.filter((p) => Number(p.calories) > 0).length;
                          return loggedDays > 0
                            ? `${loggedDays} Days Logged`
                            : "Fresh Start";
                        })(),
                        sub: "This Week",
                        badge: progress.some((p) => Number(p.calories) > 0) ? "Active" : "Day 1",
                      },
                    ].map((item) => (
                      <StaggerItem key={item.sub} variant="slideRight">
                        <div className="vitality-micro-item">
                          <div className={"vitality-micro-icon " + item.theme}>
                            <item.icon size={15} />
                          </div>
                          <div className="vitality-micro-info">
                            <b>{item.label}</b>
                            <small>{item.sub}</small>
                          </div>
                          <span className={"vitality-micro-badge " + item.theme}>
                            {item.badge}
                          </span>
                        </div>
                      </StaggerItem>
                    ))}
                  </StaggerWrap>
                </motion.div>
              </div>

              {/* Footer tags */}
              <motion.div
                className="sanctuary-hero-footer"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7, duration: 0.5 }}
              >
                <div className="sanctuary-footer-tag">
                  <ShieldCheck size={14} />
                  <span>Guided by Coach Sujitha C.</span>
                </div>
                <div className="sanctuary-footer-tag">
                  <Leaf size={14} />
                  <span>Simple Daily Meals &amp; Healthy Habits</span>
                </div>
              </motion.div>
            </motion.section>

            {/* =========================================================
                SANCTUARY INTAKE CONSULTATION CARD (RESPONSIVE & DYNAMIC)
                ========================================================= */}
            <FadeUp delay={0.08}>
              <CoachAssessmentCard />
              <div className="sanctuary-intake-card">
                <div className="sanctuary-intake-main">
                  <div className={`sanctuary-intake-icon ${hasAssessment ? "active" : ""}`}>
                    <ClipboardCheck size={24} />
                  </div>
                  <div className="sanctuary-intake-body">
                    <div className="sanctuary-intake-tags">
                      <span className={`sanctuary-intake-badge ${hasAssessment ? "active" : ""}`}>
                        {hasAssessment ? "✓ Health Form Saved" : "New Client"}
                      </span>
                      <span className="sanctuary-intake-meta">
                        {hasAssessment ? `For ${assessment?.fullName || user?.name || "Member"}` : "Quick Health Form"}
                      </span>
                    </div>
                    <h3 className="sanctuary-intake-title">
                      {hasAssessment
                        ? `Health Profile: ${assessment?.fullName || user?.name || "Member"}`
                        : "Your Health & Diet Form"}
                    </h3>
                    <p className="sanctuary-intake-desc">
                      {hasAssessment
                        ? `Your Goal: "${assessment?.mainGoal || "Healthy Whole-Food Diet"}". Shared with Coach Sujitha C. for your weekly diet plan.`
                        : "Share your height, weight, sleep, and food choices so Coach Sujitha can create your personal meal plan."}
                    </p>

                    {/* Dynamic Vitals Pill Rail based on user's assessment queries */}
                    {hasAssessment && assessment && (
                      <div className="sanctuary-intake-vitals">
                        {assessment.weightKg && (
                          <span className="sanctuary-vital-pill">
                            Weight: <strong>{assessment.weightKg} kg</strong>
                          </span>
                        )}
                        {assessment.heightCm && (
                          <span className="sanctuary-vital-pill">
                            Height: <strong>{assessment.heightCm} cm</strong>
                          </span>
                        )}
                        {assessment.weightKg && assessment.heightCm && (
                          <span className="sanctuary-vital-pill">
                            BMI: <strong>{(parseFloat(assessment.weightKg) / Math.pow(parseFloat(assessment.heightCm) / 100, 2)).toFixed(1)}</strong>
                          </span>
                        )}
                        {assessment.bloodGroup && (
                          <span className="sanctuary-vital-pill">
                            Blood: <strong>{assessment.bloodGroup}</strong>
                          </span>
                        )}
                        {(assessment.dietType || assessment.dietPreference) && (
                          <span className="sanctuary-vital-pill">
                            Diet: <strong>{assessment.dietType || assessment.dietPreference}</strong>
                          </span>
                        )}
                        {assessment.totalSleepHours && (
                          <span className="sanctuary-vital-pill">
                            Sleep: <strong>{assessment.totalSleepHours} hrs/night</strong>
                          </span>
                        )}
                        {assessment.otherHealthConcerns && (
                          <span className="sanctuary-vital-pill">
                            Focus: <strong>{assessment.otherHealthConcerns}</strong>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="sanctuary-intake-action">
                  <Link href={hasAssessment ? "/health-assessment" : "/assessment?returnTo=/wellness"} className="sanctuary-intake-btn">
                    <span>{hasAssessment ? "View Health Form" : "Fill Health Form"}</span>
                    <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </FadeUp>

            {/* =========================================================
                2. METABOLIC BENTO GRID
                ========================================================= */}
            <FadeUp delay={0.1}>
              <div>
                <div className="section-heading compact">
                  <div>
                    <span className="eyebrow">TODAY&apos;S SUMMARY</span>
                    <h2>Calories &amp; Nutrients Today</h2>
                  </div>
                  <motion.div whileHover={{ x: 3 }}>
                    <Link href="/diary" className="text-link">
                      Open Food Diary
                      <ArrowRight size={15} />
                    </Link>
                  </motion.div>
                </div>

                <StaggerWrap className="stats-grid luxury-bento">
                  {/* Calorie Ring Card */}
                  <StaggerItem>
                    <AnimatedCard className="stat-card luxury-card calorie-card">
                      <div className="stat-top">
                        <span className="stat-title">Today&apos;s Calories</span>
                        <motion.span
                          className="stat-badge-icon amber"
                          animate={{ rotate: [0, 10, -8, 0] }}
                          transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                        >
                          <Flame size={16} />
                        </motion.span>
                      </div>

                      <div className="calorie-body">
                        <div className="calorie-meta">
                          <strong>
                            <CountUp value={total} />
                            <small>/ {number(targetGoal)} kcal</small>
                          </strong>
                          <div className="calorie-status-pill">
                            {total <= targetGoal ? (
                              <FloatingBadge className="status-on-track">
                                {number(targetGoal - total)} kcal remaining
                              </FloatingBadge>
                            ) : (
                              <FloatingBadge className="status-over">
                                +{number(total - targetGoal)} kcal over target
                              </FloatingBadge>
                            )}
                          </div>
                        </div>

                        <motion.div
                          className="calorie-conic-ring"
                          style={
                            {
                              "--fill-deg": `${Math.min(360, Math.round((total / targetGoal) * 360))}deg`,
                            } as React.CSSProperties
                          }
                          title={`${Math.round((total / targetGoal) * 100)}% of goal`}
                          whileHover={{ scale: 1.08 }}
                          transition={{ type: "spring", stiffness: 360, damping: 24 }}
                        >
                          <div className="conic-ring-inner">
                            <Flame size={20} className="pulse-icon" />
                          </div>
                        </motion.div>
                      </div>

                      <ProgressBar
                        percent={Math.min(100, Math.round((total / targetGoal) * 100))}
                        className="macro-line-fill amber-gradient"
                        style={{ height: "6px", borderRadius: "10px" }}
                      />
                    </AnimatedCard>
                  </StaggerItem>

                  {/* Macro Cards */}
                  {nutrients.map((n, i) => {
                    const targetMax = [100, 220, 65][i];
                    const percent = Math.min(100, Math.round((n.value / targetMax) * 100));
                    const themes = ["indigo", "amber", "emerald"];
                    const labels = ["Protein", "Carbs", "Healthy Fats"];
                    const icons = [Zap, Flame, Leaf];
                    const IconComponent = icons[i];

                    return (
                      <StaggerItem key={n.name}>
                        <AnimatedCard className={"stat-card luxury-card macro-card " + themes[i]} delay={i * 0.06}>
                          <div className="stat-top">
                            <span className="stat-title">{labels[i]}</span>
                            <span className={"stat-badge-icon " + themes[i]}>
                              <IconComponent size={15} />
                            </span>
                          </div>

                          <div className="macro-metric">
                            <strong>
                              <CountUp value={n.value} />
                              <small> g</small>
                            </strong>
                            <FloatingBadge className={"macro-pill " + themes[i]}>
                              {percent}% target
                            </FloatingBadge>
                          </div>

                          <div className="macro-line-track">
                            <ProgressBar
                              percent={percent}
                              className={"macro-line-fill " + themes[i] + "-gradient"}
                            />
                          </div>

                          <div className="macro-footer-info">
                            <small>{targetMax}g daily target</small>
                            <small className="macro-rem">
                              {Math.max(0, targetMax - Math.round(n.value))}g to go
                            </small>
                          </div>
                        </AnimatedCard>
                      </StaggerItem>
                    );
                  })}
                </StaggerWrap>
              </div>
            </FadeUp>

            {/* =========================================================
                3. INTERACTIVE HYDRATION TRACKER
                ========================================================= */}
            <FadeUp delay={0.12}>
              <div className="hydration-strip panel luxury-panel">
                <div className="hydration-left">
                  <motion.div
                    className="hydration-icon-wrap"
                    animate={{ y: [0, -4, 0] }}
                    transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
                  >
                    <Droplets size={24} />
                  </motion.div>
                  <div className="hydration-text">
                    <div className="hydration-title-row">
                      <h3>Today&apos;s Water Intake</h3>
                      <FloatingBadge className="hydration-status-tag">
                        {Math.round(waterMl / 250)} / {Math.max(1, Math.round(waterGoalMl / 250))} glasses ({Math.round((waterMl / (waterGoalMl || 2500)) * 100)}%)
                      </FloatingBadge>
                    </div>
                    <p>
                      Tap <strong>+1 Glass (250 ml)</strong> or <strong>+1 Bottle (500 ml)</strong> each time you drink water today.
                    </p>
                    <div className="hydration-progress-bar">
                      <ProgressBar
                        percent={Math.min(100, Math.round((waterMl / (waterGoalMl || 2500)) * 100))}
                        className="hydration-progress-fill"
                      />
                    </div>
                  </div>
                </div>

                <div className="hydration-actions-dock">
                  <div className="hydration-readout">
                    <motion.b
                      key={waterMl}
                      initial={{ scale: 1.2, color: "#0284c7" }}
                      animate={{ scale: 1, color: "#0369a1" }}
                      transition={{ duration: 0.35 }}
                    >
                      {number(waterMl)}
                    </motion.b>
                    <span>/ {number(waterGoalMl)} ml</span>
                  </div>
                  <div className="hydration-buttons">
                    <AnimatedButton
                      className="btn-water-reset"
                      onClick={() => addWater(-250)}
                      disabled={waterMl <= 0}
                    >
                      <span title="Remove 250 ml" style={{ display: "inline-flex" }}>
                        <Minus size={13} />
                      </span>
                    </AnimatedButton>
                    <AnimatedButton className="btn-water-quick" onClick={() => addWater(250)}>
                      <Plus size={14} />
                      <span>1 Glass (250 ml)</span>
                    </AnimatedButton>
                    <AnimatedButton className="btn-water-quick" onClick={() => addWater(500)}>
                      <Plus size={14} />
                      <span>1 Bottle (500 ml)</span>
                    </AnimatedButton>
                    <AnimatedButton className="btn-water-reset" onClick={resetWater}>
                      <span title="Reset today's water" style={{ display: "inline-flex" }}>
                        <RotateCcw size={13} />
                      </span>
                    </AnimatedButton>
                  </div>
                </div>
              </div>
            </FadeUp>

            {/* =========================================================
                4. 7-DAY CHART & COACH CONCIERGE
                ========================================================= */}
            <FadeUp delay={0.15}>
              <div className="dashboard-columns">
                {/* Chart Panel */}
                <AnimatedCard className="panel chart-panel luxury-panel" delay={0}>
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">WEEKLY SUMMARY</span>
                      <h2>Last 7 Days Calories</h2>
                    </div>
                    <FloatingBadge className="pill gold-pill">
                      Goal: {number(targetGoal)} kcal / day
                    </FloatingBadge>
                  </div>

                  <Chart data={progress} goal={targetGoal} />

                  <div className="chart-legend-luxury">
                    <div className="legend-item">
                      <span className="legend-indicator fill" />
                      <span>Food Logged</span>
                    </div>
                    <div className="legend-item">
                      <span className="legend-indicator line" />
                      <span>Daily Goal ({number(targetGoal)} kcal)</span>
                    </div>
                  </div>
                </AnimatedCard>

                {/* Coach Concierge Suite */}
                <AnimatedCard className="next-session panel luxury-panel concierge-card" delay={0.06}>
                  <div className="concierge-card-badge">
                    <span className="eyebrow">YOUR COACH</span>
                    <FloatingBadge className="verified-shield">
                      <ShieldCheck size={14} />
                      <span>Verified Coach</span>
                    </FloatingBadge>
                  </div>

                  <h2>Next Video Session</h2>

                  {nextAppointment ? (
                    <div className="coach-booking-luxury">
                      <motion.div
                        className="coach-profile-row"
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.3, duration: 0.4 }}
                      >
                        <motion.span
                          className="avatar luxury-avatar"
                          whileHover={{ scale: 1.08, rotate: 5 }}
                        >
                          <Leaf size={24} />
                        </motion.span>
                        <div className="coach-info">
                          <b>Coach Sujitha C.</b>
                          <small>1-on-1 Video Consultation</small>
                          <span className="coach-tag">Private Video Call</span>
                        </div>
                      </motion.div>

                      <motion.div
                        className="session-time-luxury"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.42 }}
                      >
                        <CalendarDays size={18} />
                        <span>{fmt(nextAppointment.starts_at)}</span>
                      </motion.div>

                      <StaggerWrap className="session-actions-luxury">
                        <StaggerItem>
                          <motion.div whileHover={{ y: -2, scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                            <Link className="btn primary luxury-btn wide" href="/sessions">
                              <Video size={16} />
                              <span>Join Video Call</span>
                            </Link>
                          </motion.div>
                        </StaggerItem>
                        <StaggerItem>
                          <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.98 }}>
                            <Link className="btn secondary luxury-btn-outline wide" href="/appointments">
                              <span>Change Time / View Details</span>
                              <ArrowUpRight size={14} />
                            </Link>
                          </motion.div>
                        </StaggerItem>
                      </StaggerWrap>
                    </div>
                  ) : (
                    <div className="coach-empty-luxury">
                      <motion.div
                        className="coach-empty-icon"
                        animate={{ y: [0, -6, 0] }}
                        transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                      >
                        <CalendarDays size={32} />
                      </motion.div>
                      <p>
                        Have questions about your diet, meals, or workouts?
                        Book a 30-minute video call with Coach Sujitha.
                      </p>
                      <motion.div whileHover={{ y: -2, scale: 1.01 }} whileTap={{ scale: 0.98 }}>
                        <Link href="/appointments" className="btn primary luxury-btn wide">
                          <span>Book Appointment</span>
                          <ArrowRight size={15} />
                        </Link>
                      </motion.div>
                    </div>
                  )}

                  <p className="concierge-fine-print">
                    <ShieldCheck size={13} />
                    <span>Your video call is private and secure.</span>
                  </p>
                </AnimatedCard>
              </div>
            </FadeUp>

            {/* =========================================================
                5. CURATED WELLNESS LIBRARY
                ========================================================= */}
            <FadeUp delay={0.18}>
              <section className="recommendations panel luxury-panel">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">FOR YOU</span>
                    <h2>Recommended Recipes &amp; Guides</h2>
                  </div>
                  <motion.div whileHover={{ x: 4 }}>
                    <Link href="/discover" className="text-link">
                      See All Recipes &amp; Guides
                      <ArrowRight size={16} />
                    </Link>
                  </motion.div>
                </div>
                {cards(content.slice(0, 3))}
              </section>
            </FadeUp>

            {/* =========================================================
                6. DAILY LONGEVITY WISDOM QUOTE
                ========================================================= */}
            <FadeUp delay={0.22}>
              <motion.div
                className="daily-wisdom-card"
                whileHover={{ scale: 1.01, boxShadow: "0 8px 30px rgba(180,130,80,0.12)" }}
              >
                <motion.div
                  className="wisdom-icon-box"
                  animate={{ rotate: [0, 6, -4, 0], scale: [1, 1.05, 1] }}
                  transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                >
                  <Sun size={22} strokeWidth={2.2} />
                </motion.div>
                <div className="wisdom-text">
                  <span className="wisdom-kicker">DAILY TIP</span>
                  <blockquote>
                    &ldquo;Small healthy choices repeated each day quietly build lasting health, energy, and peace of mind.&rdquo;
                  </blockquote>
                  <cite>— Chat Heal Wellness</cite>
                </div>
              </motion.div>
            </FadeUp>
          </div>
        </PageTransition>
      )}
    </>
  );
}
