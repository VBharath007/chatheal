"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import HealthAssessmentEditor from "./HealthAssessmentEditor";
import {
  ClipboardCheck,
  Activity,
  Flame,
  Leaf,
  Heart,
  Moon,
  Sun,
  Clock,
  Dumbbell,
  Utensils,
  CheckCircle2,
  AlertCircle,
  Printer,
  Copy,
  Send,
  Edit3,
  Scale,
  Ruler,
  Sparkles,
  Coffee,
  Apple,
  ShieldCheck,
  ChevronRight,
  ArrowUpRight,
  User,
  Phone,
  Calendar,
  Briefcase,
  AlertTriangle,
  RotateCcw,
  Check
} from "lucide-react";
import {
  PageTransition,
  FadeUp,
  StaggerWrap,
  StaggerItem,
  motion,
} from "../motion";
import { usePortal } from "../portal-context";
import CoachAssessmentCard from "./CoachAssessmentCard";
import { printClientAssessmentPdf } from "@/lib/assessmentPdf";
import styles from "./HealthAssessmentScreen.module.css";

interface AssessmentRecord {
  fullName?: string;
  age?: string;
  dob?: string;
  bloodGroup?: string;
  contactNumber?: string;
  weightKg?: string;
  heightCm?: string;
  waistCm?: string;
  hipCm?: string;
  chestCm?: string;
  armCm?: string;
  thighCm?: string;
  qualification?: string;
  occupation?: string;
  workType?: string;
  workingHours?: string;
  sleepTime?: string;
  wakeTime?: string;
  totalSleepHours?: string;
  fallAsleepImmediately?: string;
  fallAsleepDuration?: string;
  wakeDuringNight?: string;
  refreshedAfterWaking?: string;
  takingMedicines?: string;
  medicinesDetails?: string;
  constipation?: string;
  irregularPeriods?: string;
  surgeries?: string;
  surgeriesDetails?: string;
  jointOrBodyPain?: string;
  painDetails?: string;
  otherHealthConcerns?: string;
  meditation?: string;
  meditationFrequency?: string;
  exercise?: string;
  gym?: string;
  gymDays?: string;
  walking?: string;
  walkingDuration?: string;
  cardio?: string;
  cardioType?: string;
  yoga?: string;
  yogaDays?: string;
  otherSports?: string;
  foodAllergies?: string;
  allergiesDetails?: string;
  dietType?: string;
  dietOtherDetails?: string;
  veganDuration?: string;
  consumeTofu?: string;
  consumePlantProtein?: string;
  plantProteinDetails?: string;
  nonVegFoods?: string[];
  nonVegOtherDetails?: string;
  avoidNonVegSpecificDays?: string;
  avoidNonVegDays?: string[];
  dislikedFoods?: string;
  drinkTea?: string;
  teaCups?: string;
  drinkCoffee?: string;
  coffeeCups?: string;
  addSugar?: string;
  sugarAmount?: string;
  usualBreakfastTime?: string;
  usualLunchTime?: string;
  usualDinnerTime?: string;
  snacksBetweenMeals?: string;
  snackTime?: string;
  convenientBreakfastTime?: string;
  convenientLunchTime?: string;
  convenientDinnerTime?: string;
  difficultyFixedTiming?: string;
  difficultyTimingDetails?: string;
  alcohol?: string;
  tobacco?: string;
  otherSubstances?: string;
  planRequired?: string;
  recommendedPlan?: string;
  recommendationReason?: string;
  recommendationFocus?: string[];
  recommendationSource?: string;
  planDuration?: string;
  mainGoal?: string;
  additionalInfo?: string;
  healthConditions?: string[];
  declarationConfirmed?: boolean;
  declarationDate?: string;
  signature?: string;
  submittedAt?: string;
}

export default function HealthAssessmentScreen() {
  const { user } = usePortal();
  const [data, setData] = useState<AssessmentRecord | null>(null);
  const [copied, setCopied] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [editing, setEditing] = useState(false);
  const [editingStep, setEditingStep] = useState(0);
  const [linkEmail, setLinkEmail] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!user?.id) {
      setData(null);
      return;
    }
    const storageKey = `chatheal_client_assessment_${user.id}`;
    let active = true;
    api("/assessment", "GET")
      .then((remote) => {
        if (!active) return;
        if (remote && typeof remote === "object") {
          setData(remote);
          try {
            localStorage.setItem(storageKey, JSON.stringify(remote));
          } catch {}
          return;
        }
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          try {
            setData(JSON.parse(saved));
            return;
          } catch {}
        }
        setData(null);
      })
      .catch(() => {
        if (!active) return;
        const saved = localStorage.getItem(storageKey);
        if (saved) {
          try {
            setData(JSON.parse(saved));
            return;
          } catch {}
        }
        setData(null);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  // Derived Calculations
  const weight = data?.weightKg ? parseFloat(data.weightKg) : 0;
  const height = data?.heightCm ? parseFloat(data.heightCm) : 0;
  let bmi: number | null = null;
  let bmiCategory = "Healthy Weight";
  let bmiClass = styles.bmiHealthy;
  let needlePercent = 50;

  if (weight > 0 && height > 0) {
    const heightM = height / 100;
    bmi = parseFloat((weight / (heightM * heightM)).toFixed(1));

    if (bmi < 18.5) {
      bmiCategory = "Underweight (< 18.5)";
      bmiClass = styles.bmiUnderweight;
    } else if (bmi <= 24.9) {
      bmiCategory = "Healthy Weight (18.5 - 24.9)";
      bmiClass = styles.bmiHealthy;
    } else if (bmi <= 29.9) {
      bmiCategory = "Overweight (25.0 - 29.9)";
      bmiClass = styles.bmiOverweight;
    } else {
      bmiCategory = "Obese Baseline (≥ 30.0)";
      bmiClass = styles.bmiObese;
    }

    // Gauge track calculation: 14 to 38
    needlePercent = Math.min(Math.max(((bmi - 14) / (38 - 14)) * 100, 4), 96);
  }

  // Waist-to-Hip Ratio
  const waist = data?.waistCm ? parseFloat(data.waistCm) : null;
  const hip = data?.hipCm ? parseFloat(data.hipCm) : null;
  const whr = waist && hip && hip > 0 ? (waist / hip).toFixed(2) : null;

  // WhatsApp formatted string generator matching all 13 sections + declaration
  const formatWhatsAppText = () => {
    if (!data) return "";
    const nonVegDisplay = Array.isArray(data.nonVegFoods) && data.nonVegFoods.length
      ? data.nonVegFoods
          .map((f) => (f === "Other" && data.nonVegOtherDetails ? `Other (${data.nonVegOtherDetails})` : f))
          .join(", ")
      : "-";
    const avoidDaysDisplay =
      data.avoidNonVegSpecificDays === "Yes"
        ? `Yes (${Array.isArray(data.avoidNonVegDays) && data.avoidNonVegDays.length ? data.avoidNonVegDays.join(", ") : "-"})`
        : data.avoidNonVegSpecificDays || "-";

    return `*HEALTH, LIFESTYLE & DIET ASSESSMENT FORM*

*1. PERSONAL DETAILS*
• Name: ${data.fullName || user?.name || "-"}
• Age: ${data.age || "-"}
• Date of Birth: ${data.dob || "-"}
• Blood Group: ${data.bloodGroup || "-"}
• Contact Number: ${data.contactNumber || user?.phone || "-"}

*2. CURRENT BODY MEASUREMENTS*
• Weight (kg): ${data.weightKg || "-"}
• Height (cm): ${data.heightCm || "-"}${bmi ? ` (BMI: ${bmi} - ${bmiCategory})` : ""}
• Waist (cm): ${data.waistCm || "-"} | Hip (cm): ${data.hipCm || "-"} | Chest (cm): ${data.chestCm || "-"}
• Arm (cm): ${data.armCm || "-"} | Thigh (cm): ${data.thighCm || "-"}

*3. EDUCATION & WORK*
• Education / Qualification: ${data.qualification || "-"}
• Occupation: ${data.occupation || "-"}
• Work type: ${data.workType || "-"}
• Working hours per day: ${data.workingHours || "-"}

*4. SLEEP*
• Sleeping time: ${data.sleepTime || "-"} | Wake-up time: ${data.wakeTime || "-"} | Total sleep hours: ${data.totalSleepHours || "-"}
• Fall asleep immediately: ${data.fallAsleepImmediately || "-"}${data.fallAsleepImmediately === "No" && data.fallAsleepDuration ? ` (${data.fallAsleepDuration})` : ""}
• Wake up during the night: ${data.wakeDuringNight || "-"}
• Feel refreshed after waking: ${data.refreshedAfterWaking || "-"}

*5. HEALTH*
• Medicines / supplements: ${data.takingMedicines || "-"}${data.takingMedicines === "Yes" && data.medicinesDetails ? ` (${data.medicinesDetails})` : ""}
• Constipation problem: ${data.constipation || "-"}
• Irregular periods: ${data.irregularPeriods || "-"}
• Previous surgeries: ${data.surgeries || "-"}${data.surgeries === "Yes" && data.surgeriesDetails ? ` (${data.surgeriesDetails})` : ""}
• Joint or body pain: ${data.jointOrBodyPain || "-"}${data.jointOrBodyPain === "Yes" && data.painDetails ? ` (${data.painDetails})` : ""}
• Other health concerns: ${data.otherHealthConcerns || "-"}

*6. MEDITATION*
• Practice meditation: ${data.meditation || "-"}${data.meditation === "Yes" && data.meditationFrequency ? ` (${data.meditationFrequency})` : ""}

*7. EXERCISE & PHYSICAL ACTIVITY*
• Do you exercise: ${data.exercise || "-"}
• Gym: ${data.gym || "-"}${data.gymDays ? ` (${data.gymDays})` : ""}
• Walking: ${data.walking || "-"}${data.walkingDuration ? ` (${data.walkingDuration})` : ""}
• Cardio: ${data.cardio || "-"}${data.cardioType ? ` (${data.cardioType})` : ""}
• Yoga: ${data.yoga || "-"}${data.yogaDays ? ` (${data.yogaDays})` : ""}
• Other physical activity / sports: ${data.otherSports || "-"}

*8. FOOD & DIET*
• Food allergies: ${data.foodAllergies || "-"}${data.foodAllergies === "Yes" && data.allergiesDetails ? ` (${data.allergiesDetails})` : ""}
• Diet: ${data.dietType || "-"}${data.dietType === "Other" && data.dietOtherDetails ? ` (${data.dietOtherDetails})` : ""}
• Vegan duration: ${data.veganDuration || "-"}
• Consume tofu: ${data.consumeTofu || "-"}
• Other plant-based protein: ${data.consumePlantProtein || "-"}${data.consumePlantProtein === "Yes" && data.plantProteinDetails ? ` (${data.plantProteinDetails})` : ""}
• Non-veg foods: ${nonVegDisplay}
• Avoid non-veg on specific days: ${avoidDaysDisplay}
• Foods avoided or disliked: ${data.dislikedFoods || "-"}

*9. TEA & COFFEE*
• Drink tea: ${data.drinkTea || "-"}${data.drinkTea === "Yes" && data.teaCups ? ` (${data.teaCups}/day)` : ""}
• Drink coffee: ${data.drinkCoffee || "-"}${data.drinkCoffee === "Yes" && data.coffeeCups ? ` (${data.coffeeCups}/day)` : ""}
• Add sugar: ${data.addSugar || "-"}${data.addSugar === "Yes" && data.sugarAmount ? ` (${data.sugarAmount} per cup)` : ""}

*10. MEAL TIMING & CONVENIENCE*
• Usual timings: Breakfast ${data.usualBreakfastTime || "-"} | Lunch ${data.usualLunchTime || "-"} | Dinner ${data.usualDinnerTime || "-"}
• Snacks between meals: ${data.snacksBetweenMeals || "-"}${data.snacksBetweenMeals === "Yes" && data.snackTime ? ` (${data.snackTime})` : ""}
• Convenient timings: Breakfast ${data.convenientBreakfastTime || "-"} | Lunch ${data.convenientLunchTime || "-"} | Dinner ${data.convenientDinnerTime || "-"}
• Difficulty following fixed meal timing: ${data.difficultyFixedTiming || "-"}${data.difficultyFixedTiming === "Yes" && data.difficultyTimingDetails ? ` (${data.difficultyTimingDetails})` : ""}

*11. ALCOHOL & OTHER SUBSTANCES*
• Alcohol: ${data.alcohol || "-"}
• Tobacco / Nicotine: ${data.tobacco || "-"}
• Recreational / non-prescribed substances: ${data.otherSubstances || "-"}

*12. DIET CHART*
• Recommended Plan: ${data.recommendedPlan || data.planRequired || "-"}
• Plan required: ${data.planRequired || data.recommendedPlan || "Diet Chart Only"}
• Duration: ${data.planDuration || "-"}
• Main goal / requirement: ${data.mainGoal || "-"}

*13. ADDITIONAL INFORMATION*
• ${data.additionalInfo || "-"}

*DECLARATION*
I confirm that the information provided above is accurate to the best of my knowledge.
• Signature: ${data.signature || data.fullName || user?.name || "-"}
• Date: ${data.declarationDate || (data.submittedAt ? new Date(data.submittedAt).toISOString().slice(0, 10) : "-")}`;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(formatWhatsAppText());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  async function handleLinkEmail(e: React.FormEvent) {
    e.preventDefault();
    const clean = linkEmail.trim().toLowerCase();
    if (!clean) return;
    setLinkBusy(true);
    setLinkError("");
    try {
      const res = await api("/assessments/link-email", "POST", { email: clean });
      if (res?.assessment) {
        setData(res.assessment);
        if (user?.id) {
          try {
            localStorage.setItem(
              `chatheal_client_assessment_${user.id}`,
              JSON.stringify(res.assessment),
            );
          } catch {}
        }
        window.dispatchEvent(new CustomEvent("chatheal-assessment-linked"));
      }
    } catch (err) {
      setLinkError(
        (err as Error)?.message ||
          "Could not find an assessment for that email address.",
      );
    } finally {
      setLinkBusy(false);
    }
  }

  if (!data || (!data.fullName && !data.weightKg)) {
    return (
      <PageTransition>
        <CoachAssessmentCard />
        <div className={styles.emptyCard}>
          <div className={styles.emptyIconCircle}>
            <ClipboardCheck size={36} />
          </div>
          <h2 className={styles.emptyHeading}>Your Health Assessment is Pending</h2>
          <p className={styles.emptyText}>
            You haven&apos;t completed your 13-point clinical health intake yet. Complete it once to calibrate your personalized BMR calories, nutrient distribution, and sync directly with Dietitian Sujitha C.
          </p>

          <form
            onSubmit={handleLinkEmail}
            style={{
              width: "100%",
              maxWidth: "520px",
              margin: "6px auto 22px",
              padding: "16px 18px",
              borderRadius: "14px",
              background: "#f8fafc",
              border: "1px solid #cbd5e1",
              textAlign: "left",
            }}
          >
            <strong style={{ display: "block", fontSize: "14px", color: "#0f172a", marginBottom: "4px" }}>
              Already filled the Health Assessment with another email?
            </strong>
            <p style={{ fontSize: "12.5px", color: "#475569", margin: "0 0 10px" }}>
              Enter the email ID you used in the assessment form — we&apos;ll load your full details, coach reply, and package options right here.
            </p>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <input
                type="email"
                required
                placeholder="Enter assessment email ID (e.g. name@gmail.com)"
                value={linkEmail}
                onChange={(e) => setLinkEmail(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: "200px",
                  padding: "10px 12px",
                  borderRadius: "10px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                }}
              />
              <button
                type="submit"
                disabled={linkBusy || !linkEmail.trim()}
                className={styles.btnActionPrimary}
                style={{ margin: 0, whiteSpace: "nowrap" }}
              >
                {linkBusy ? "Loading..." : "Fetch My Assessment"}
              </button>
            </div>
            {linkError && (
              <p style={{ color: "#b91c1c", fontSize: "12.5px", margin: "8px 0 0" }}>
                {linkError}
              </p>
            )}
          </form>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "center" }}>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className={styles.btnActionPrimary}
              style={{ margin: 0 }}
            >
              <Edit3 size={16} />
              <span>Fill Complete 13-Section Form Here</span>
            </button>
            <Link href="/assessment" className={styles.btnActionSecondary}>
              <Sparkles size={16} />
              <span>Quick Intake Form</span>
              <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </PageTransition>
    );
  }

  const hasSleepData = Boolean(
    data?.occupation ||
      data?.qualification ||
      data?.workType ||
      data?.workingHours ||
      data?.sleepTime ||
      data?.wakeTime ||
      data?.totalSleepHours ||
      data?.fallAsleepImmediately ||
      data?.wakeDuringNight ||
      data?.refreshedAfterWaking,
  );
  const hasClinicalData = Boolean(
    data?.takingMedicines ||
      data?.constipation ||
      data?.irregularPeriods ||
      data?.surgeries ||
      data?.jointOrBodyPain ||
      data?.otherHealthConcerns ||
      (Array.isArray(data?.healthConditions) && data.healthConditions.length > 0),
  );
  const hasFitnessData = Boolean(
    data?.exercise ||
      data?.gym ||
      data?.walking ||
      data?.cardio ||
      data?.yoga ||
      data?.meditation ||
      data?.otherSports,
  );
  const hasNutritionData = Boolean(
    data?.dietType ||
      data?.foodAllergies ||
      data?.veganDuration ||
      data?.consumeTofu ||
      data?.consumePlantProtein ||
      data?.dislikedFoods ||
      (data?.nonVegFoods && data.nonVegFoods.length > 0) ||
      data?.avoidNonVegSpecificDays ||
      data?.drinkTea ||
      data?.drinkCoffee ||
      data?.addSugar ||
      data?.difficultyFixedTiming ||
      data?.usualBreakfastTime ||
      data?.usualLunchTime ||
      data?.usualDinnerTime ||
      data?.convenientBreakfastTime ||
      data?.convenientLunchTime ||
      data?.convenientDinnerTime ||
      data?.snacksBetweenMeals,
  );

  const isVisible = (sectionName: string, _hasContent = true) =>
    activeFilter === "all" || activeFilter === sectionName;

  const visibleHalfKeys = [
    isVisible("vitals") ? "vitals" : null,
    isVisible("sleep", hasSleepData) ? "sleep" : null,
    isVisible("clinical", hasClinicalData) ? "clinical" : null,
    isVisible("fitness", hasFitnessData) ? "fitness" : null,
  ].filter(Boolean) as string[];
  const oddFullKey =
    visibleHalfKeys.length % 2 === 1
      ? visibleHalfKeys[visibleHalfKeys.length - 1]
      : "";

  const openEditAt = (stepIdx = 0) => {
    setEditingStep(stepIdx);
    setEditing(true);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const renderUpdatePill = (stepIdx: number, label = "Update") => (
    <button
      type="button"
      onClick={() => openEditAt(stepIdx)}
      className={styles.panelEditBtn}
      title="Jump to this section in the assessment editor"
    >
      <Edit3 size={12} />
      <span>{label}</span>
    </button>
  );

  const renderInlineUpdateBtn = (stepIdx: number) => (
    <button
      type="button"
      onClick={() => openEditAt(stepIdx)}
      className={styles.inlineUpdateBtn}
    >
      <Edit3 size={12} />
      <span>Update Responses</span>
    </button>
  );

  if (editing) {
    return (
      <PageTransition>
        <HealthAssessmentEditor
          initialData={data || {}}
          initialStep={editingStep}
          userName={user?.name}
          userId={user?.id}
          onCancel={() => setEditing(false)}
          onSave={(updated) => {
            setData(updated);
            setEditing(false);
          }}
        />
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <div className={styles.container}>
        <CoachAssessmentCard />
        {/* Executive Sanctuary Header */}
        <section className={styles.heroCard}>
          <div className={styles.heroTop}>
            <div className={styles.heroTitles}>
              <span className={styles.heroKicker}>
                <Sparkles size={12} />
                CLINICAL HEALTH PROFILE &amp; ASSESSMENT
              </span>
              <h1 className={styles.heroHeading}>
                {user?.name || data.fullName || "Client"}&rsquo;s Assessment Baseline
              </h1>
              <p className={styles.heroSubtitle}>
                Your complete 13-point anthropometric measurements, circadian sleep rhythm, digestive health history, and nutrition schedule recorded and verified with Dietitian Sujitha C.
              </p>

              <div className={styles.heroMetaRow}>
                <span className={styles.syncBadge}>
                  <span className={styles.pulseDot} />
                  Synchronized with Coach Sujitha C.
                </span>
                {data.bloodGroup && (
                  <span className={styles.metaPill}>
                    <Heart size={13} style={{ color: "#d9485f" }} />
                    Blood Group: <b>{data.bloodGroup}</b>
                  </span>
                )}
                {data.age && (
                  <span className={styles.metaPill}>
                    <User size={13} />
                    Age: <b>{data.age} yrs</b>
                  </span>
                )}
                {data.contactNumber && (
                  <span className={styles.metaPill}>
                    <Phone size={13} />
                    <b>{data.contactNumber}</b>
                  </span>
                )}
                {data.submittedAt && (
                  <span className={styles.metaPill}>
                    <Calendar size={13} />
                    Last Updated:{" "}
                    <b>
                      {new Date(data.submittedAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </b>
                  </span>
                )}
              </div>
            </div>

            {/* Action Buttons Toolbar */}
            <div className={styles.actionToolbar}>
              <button
                type="button"
                onClick={() => openEditAt(0)}
                className={styles.btnActionSecondary}
                title="Update your assessment measurements and routines"
              >
                <Edit3 size={15} />
                <span>Update Responses</span>
              </button>

              <a
                href={`https://wa.me/918248862343?text=${encodeURIComponent(formatWhatsAppText())}`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.btnActionWhatsApp}
                title="Send full clinical assessment to Sujitha on WhatsApp"
              >
                <Send size={15} />
                <span>Transmit to Sujitha</span>
              </a>

              <button
                type="button"
                onClick={handleCopy}
                className={styles.btnActionSecondary}
                title="Copy full text summary to clipboard"
              >
                {copied ? <Check size={15} style={{ color: "#166534" }} /> : <Copy size={15} />}
                <span>{copied ? "Copied!" : "Copy Text"}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  printClientAssessmentPdf(data, {
                    name: user?.name,
                    email: user?.email,
                    goalCalories: user?.goal,
                  })
                }
                className={styles.btnActionSecondary}
                title="Download / Save filled assessment responses as PDF"
              >
                <Printer size={15} />
                <span>Save PDF</span>
              </button>
            </div>
          </div>

          {/* 4-KPI Overview Strip */}
          <div className={styles.kpiStrip}>
            <div className={styles.kpiCard}>
              <div className={styles.kpiIconWrap} style={{ background: "#e8f5e9", color: "#1b5e20" }}>
                <Scale size={20} />
              </div>
              <div className={styles.kpiBody}>
                <span className={styles.kpiLabel}>Baseline Weight</span>
                <span className={styles.kpiValue}>
                  {data.weightKg ? `${data.weightKg} kg` : "—"}
                </span>
                <span className={styles.kpiSub}>
                  Height: {data.heightCm ? `${data.heightCm} cm` : "—"}
                </span>
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiIconWrap} style={{ background: "#e0f2fe", color: "#0284c7" }}>
                <Activity size={20} />
              </div>
              <div className={styles.kpiBody}>
                <span className={styles.kpiLabel}>Calculated BMI</span>
                <span className={styles.kpiValue}>
                  {bmi !== null ? bmi : "—"}
                </span>
                <span className={styles.kpiSub} style={{ color: bmi && bmi <= 24.9 && bmi >= 18.5 ? "#166534" : "#b45309", fontWeight: 600 }}>
                  {bmiCategory.split("(")[0]}
                </span>
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiIconWrap} style={{ background: "#fef3c7", color: "#b45309" }}>
                <Utensils size={20} />
              </div>
              <div className={styles.kpiBody}>
                <span className={styles.kpiLabel}>Dietary Protocol</span>
                <span className={styles.kpiValue}>
                  {data.dietType || "Whole-Food"}
                </span>
                <span className={styles.kpiSub}>
                  {data.foodAllergies === "Yes" ? `Allergies: ${data.allergiesDetails || "Yes"}` : "No Food Allergies"}
                </span>
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiIconWrap} style={{ background: "#f3e8ff", color: "#7e22ce" }}>
                <Flame size={20} />
              </div>
              <div className={styles.kpiBody}>
                <span className={styles.kpiLabel}>Primary Health Goal</span>
                <span className={styles.kpiValue} style={{ fontSize: "15px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "160px" }}>
                  {data.mainGoal || "Metabolic Wellness"}
                </span>
                <span className={styles.kpiSub}>
                  {data.planDuration ? `${data.planDuration} Plan` : "Coaching Track"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Section Quick Jump Filter Rail */}
        <div className={styles.navRail}>
          {[
            ["all", "All Sections", ClipboardCheck],
            ["vitals", "1–2. Biometrics & BMI", Scale],
            ["sleep", "3–4. Work & Sleep", Moon],
            ["clinical", "5. Clinical Health", Heart],
            ["fitness", "6–7. Exercise & Yoga", Dumbbell],
            ["nutrition", "8–10. Diet & Meals", Utensils],
            ["goals", "11–13. Plan & Declaration", Sparkles],
          ].map(([id, label, IconComponent]: any) => (
            <button
              key={id}
              type="button"
              className={`${styles.navRailBtn} ${activeFilter === id ? styles.navRailBtnActive : ""}`}
              onClick={() => setActiveFilter(id)}
            >
              <IconComponent size={14} />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* 2-Column Responsive Sanctuary Grid */}
        <div className={styles.gridTwoCol}>
          {/* CARD 1: Precision Anthropometrics & Real-Time BMI Spectrum */}
          {isVisible("vitals") && (
            <FadeUp as="section" className={`${styles.panelCard} ${oddFullKey === "vitals" ? styles.gridFullWidth : ""}`}>
              <div className={styles.panelHeader}>
                <div className={`${styles.panelIcon} ${styles.iconEmerald}`}>
                  <Scale size={20} />
                </div>
                <div className={styles.panelTitleWrap}>
                  <span className={styles.panelEyebrow}>SECTION 01 · ANTHROPOMETRICS</span>
                  <h2 className={styles.panelTitle}>Body Measurements &amp; Precision BMI</h2>
                </div>
                {renderUpdatePill(0)}
              </div>

              {/* Real-Time Precision BMI Spectrum Gauge */}
              <div className={styles.bmiInstrument}>
                <div className={styles.bmiTopRow}>
                  <div className={styles.bmiScoreGroup}>
                    <span className={styles.bmiNumber}>{bmi !== null ? bmi : "—"}</span>
                    <span className={styles.bmiScoreLabel}>Calculated BMI</span>
                  </div>
                  <div className={`${styles.bmiCategoryPill} ${bmiClass}`}>
                    <Sparkles size={14} />
                    <span>{bmiCategory}</span>
                  </div>
                </div>

                <div className={styles.bmiGaugeWrap}>
                  <div className={styles.bmiTrack}>
                    <div className={styles.segUnder} title="Underweight (< 18.5)" />
                    <div className={styles.segNormal} title="Healthy (18.5 - 24.9)" />
                    <div className={styles.segOver} title="Overweight (25 - 29.9)" />
                    <div className={styles.segObese} title="Obese (≥ 30.0)" />
                  </div>
                  <div className={styles.bmiLegendRow}>
                    <span>&lt; 18.5 Under</span>
                    <span>18.5 - 24.9 Normal</span>
                    <span>25 - 29.9 Over</span>
                    <span>≥ 30 Obese</span>
                  </div>
                </div>
              </div>

              {/* Filled Body Measurements Grid */}
              <div className={styles.circumferenceGrid}>
                {data.weightKg && (
                  <div className={styles.circumferenceItem}>
                    <span className={styles.circumferenceLabel}>Weight</span>
                    <span className={styles.circumferenceValue}>{data.weightKg} kg</span>
                  </div>
                )}
                {data.heightCm && (
                  <div className={styles.circumferenceItem}>
                    <span className={styles.circumferenceLabel}>Height</span>
                    <span className={styles.circumferenceValue}>{data.heightCm} cm</span>
                  </div>
                )}
                {data.waistCm && (
                  <div className={styles.circumferenceItem}>
                    <span className={styles.circumferenceLabel}>Waist</span>
                    <span className={styles.circumferenceValue}>{data.waistCm} cm</span>
                  </div>
                )}
                {data.hipCm && (
                  <div className={styles.circumferenceItem}>
                    <span className={styles.circumferenceLabel}>Hip</span>
                    <span className={styles.circumferenceValue}>{data.hipCm} cm</span>
                  </div>
                )}
                {whr && (
                  <div className={styles.circumferenceItem}>
                    <span className={styles.circumferenceLabel}>WHR Ratio</span>
                    <span className={styles.circumferenceValue}>{whr}</span>
                  </div>
                )}
                {data.chestCm && (
                  <div className={styles.circumferenceItem}>
                    <span className={styles.circumferenceLabel}>Chest</span>
                    <span className={styles.circumferenceValue}>{data.chestCm} cm</span>
                  </div>
                )}
                {data.armCm && (
                  <div className={styles.circumferenceItem}>
                    <span className={styles.circumferenceLabel}>Upper Arm</span>
                    <span className={styles.circumferenceValue}>{data.armCm} cm</span>
                  </div>
                )}
                {data.thighCm && (
                  <div className={styles.circumferenceItem}>
                    <span className={styles.circumferenceLabel}>Thigh</span>
                    <span className={styles.circumferenceValue}>{data.thighCm} cm</span>
                  </div>
                )}
              </div>
            </FadeUp>
          )}

          {/* CARD 2: Work Environment, Circadian Rhythm & Sleep Health */}
          {isVisible("sleep", hasSleepData) && (
            <FadeUp as="section" className={`${styles.panelCard} ${oddFullKey === "sleep" ? styles.gridFullWidth : ""}`}>
              <div className={styles.panelHeader}>
                <div className={`${styles.panelIcon} ${styles.iconViolet}`}>
                  <Moon size={20} />
                </div>
                <div className={styles.panelTitleWrap}>
                  <span className={styles.panelEyebrow}>SECTIONS 03 – 04 · WORK &amp; SLEEP</span>
                  <h2 className={styles.panelTitle}>Work, Lifestyle &amp; Sleep Health</h2>
                </div>
                {renderUpdatePill(1)}
              </div>

              {(data.occupation ||
                data.qualification ||
                data.workType ||
                data.workingHours ||
                data.sleepTime ||
                data.wakeTime ||
                data.totalSleepHours ||
                data.fallAsleepImmediately ||
                data.wakeDuringNight ||
                data.refreshedAfterWaking) ? (
                <div className={styles.dataList}>
                  {(data.occupation || data.qualification) && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>
                        <Briefcase size={14} />
                        Education &amp; Occupation
                      </span>
                      <span className={styles.dataValue}>
                        {[data.qualification, data.occupation].filter(Boolean).join(" · ")}
                      </span>
                    </div>
                  )}

                  {(data.workType || data.workingHours) && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Work Type &amp; Hours</span>
                      <span className={styles.dataValue}>
                        {data.workType && (
                          <span className={styles.valueTagNeutral}>{data.workType}</span>
                        )}
                        {data.workingHours ? ` · ${data.workingHours}` : ""}
                      </span>
                    </div>
                  )}

                  {(data.sleepTime || data.wakeTime) && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>
                        <Clock size={14} />
                        Sleep Schedule
                      </span>
                      <span className={styles.dataValue}>
                        {`${data.sleepTime || "—"} — ${data.wakeTime || "—"}`}
                      </span>
                    </div>
                  )}

                  {data.totalSleepHours && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Total Sleep Duration</span>
                      <span className={styles.dataValue}>
                        <span className={styles.valueTagGreen}>
                          {/hour|hr/i.test(data.totalSleepHours)
                            ? data.totalSleepHours
                            : `${data.totalSleepHours} Hours`}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.fallAsleepImmediately && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Falls Asleep Immediately?</span>
                      <span className={styles.dataValue}>
                        {data.fallAsleepImmediately === "Yes" ? (
                          <span className={styles.valueTagGreen}>Yes</span>
                        ) : (
                          <span className={styles.valueTagWarning}>
                            {data.fallAsleepDuration ? `No — ${data.fallAsleepDuration}` : "No"}
                          </span>
                        )}
                      </span>
                    </div>
                  )}

                  {data.wakeDuringNight && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Wake Up During Night?</span>
                      <span className={styles.dataValue}>
                        {data.wakeDuringNight === "Yes" ? (
                          <span className={styles.valueTagWarning}>Yes</span>
                        ) : (
                          <span className={styles.valueTagGreen}>No</span>
                        )}
                      </span>
                    </div>
                  )}

                  {data.refreshedAfterWaking && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Refreshed After Waking?</span>
                      <span className={styles.dataValue}>
                        <span
                          className={
                            data.refreshedAfterWaking === "Yes"
                              ? styles.valueTagGreen
                              : data.refreshedAfterWaking === "Sometimes"
                                ? styles.valueTagWarning
                                : styles.valueTagAlert
                          }
                        >
                          {data.refreshedAfterWaking}
                        </span>
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <p className={styles.sectionMutedEmpty}>
                  No work or sleep responses added yet — click {renderInlineUpdateBtn(1)} to fill them.
                </p>
              )}
            </FadeUp>
          )}

          {/* CARD 3: Clinical Health, Digestion & Medical Background */}
          {isVisible("clinical", hasClinicalData) && (
            <FadeUp as="section" className={`${styles.panelCard} ${oddFullKey === "clinical" ? styles.gridFullWidth : ""}`}>
              <div className={styles.panelHeader}>
                <div className={`${styles.panelIcon} ${styles.iconAmber}`}>
                  <Heart size={20} />
                </div>
                <div className={styles.panelTitleWrap}>
                  <span className={styles.panelEyebrow}>SECTIONS 05 – 06 · HEALTH &amp; MEDITATION</span>
                  <h2 className={styles.panelTitle}>Clinical &amp; Digestion History</h2>
                </div>
                {renderUpdatePill(2)}
              </div>

              {(data.takingMedicines ||
                data.constipation ||
                data.irregularPeriods ||
                data.surgeries ||
                data.jointOrBodyPain ||
                data.otherHealthConcerns ||
                (Array.isArray(data.healthConditions) && data.healthConditions.length > 0)) ? (
                <div className={styles.dataList}>
                  {Array.isArray(data.healthConditions) && data.healthConditions.length > 0 && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Health Conditions &amp; Focus</span>
                      <span className={styles.dataValue}>
                        {data.healthConditions.join(", ")}
                      </span>
                    </div>
                  )}

                  {data.takingMedicines && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Medicines / Supplements</span>
                      <span className={styles.dataValue}>
                        <span
                          className={
                            data.takingMedicines === "Yes"
                              ? styles.valueTagWarning
                              : styles.valueTagGreen
                          }
                        >
                          {data.takingMedicines}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.takingMedicines === "Yes" && data.medicinesDetails && (
                    <div className={styles.detailsBlock}>
                      <div className={styles.detailsBlockTitle}>
                        <AlertTriangle size={13} style={{ color: "#d97706" }} />
                        Medication Details
                      </div>
                      <p className={styles.detailsBlockText}>{data.medicinesDetails}</p>
                    </div>
                  )}

                  {data.constipation && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Constipation Problem?</span>
                      <span className={styles.dataValue}>
                        <span
                          className={
                            data.constipation === "Yes"
                              ? styles.valueTagAlert
                              : styles.valueTagGreen
                          }
                        >
                          {data.constipation}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.irregularPeriods && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Irregular Periods?</span>
                      <span className={styles.dataValue}>
                        <span
                          className={
                            data.irregularPeriods === "Yes"
                              ? styles.valueTagAlert
                              : data.irregularPeriods === "No"
                                ? styles.valueTagGreen
                                : styles.valueTagNeutral
                          }
                        >
                          {data.irregularPeriods}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.surgeries && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Previous Surgeries</span>
                      <span className={styles.dataValue}>
                        <span
                          className={
                            data.surgeries === "Yes"
                              ? styles.valueTagWarning
                              : styles.valueTagGreen
                          }
                        >
                          {data.surgeries}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.surgeries === "Yes" && data.surgeriesDetails && (
                    <div className={styles.detailsBlock}>
                      <div className={styles.detailsBlockTitle}>Surgical History Details</div>
                      <p className={styles.detailsBlockText}>{data.surgeriesDetails}</p>
                    </div>
                  )}

                  {data.jointOrBodyPain && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Joint / Body Pain</span>
                      <span className={styles.dataValue}>
                        <span
                          className={
                            data.jointOrBodyPain === "Yes"
                              ? styles.valueTagWarning
                              : styles.valueTagGreen
                          }
                        >
                          {data.jointOrBodyPain}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.jointOrBodyPain === "Yes" && data.painDetails && (
                    <div className={styles.detailsBlock}>
                      <div className={styles.detailsBlockTitle}>Pain Location &amp; Notes</div>
                      <p className={styles.detailsBlockText}>{data.painDetails}</p>
                    </div>
                  )}

                  {data.otherHealthConcerns && (
                    <div className={styles.detailsBlock} style={{ background: "#f0fdf4", borderColor: "#bbf7d0" }}>
                      <div className={styles.detailsBlockTitle} style={{ color: "#166534" }}>
                        <Sparkles size={13} />
                        Other Health Concerns
                      </div>
                      <p className={styles.detailsBlockText}>{data.otherHealthConcerns}</p>
                    </div>
                  )}
                </div>
              ) : (
                <p className={styles.sectionMutedEmpty}>
                  No clinical health history added yet — click {renderInlineUpdateBtn(2)} to fill them.
                </p>
              )}
            </FadeUp>
          )}

          {/* CARD 4: Physical Fitness, Movement & Mindfulness */}
          {isVisible("fitness", hasFitnessData) && (
            <FadeUp as="section" className={`${styles.panelCard} ${oddFullKey === "fitness" ? styles.gridFullWidth : ""}`}>
              <div className={styles.panelHeader}>
                <div className={`${styles.panelIcon} ${styles.iconBlue}`}>
                  <Dumbbell size={20} />
                </div>
                <div className={styles.panelTitleWrap}>
                  <span className={styles.panelEyebrow}>SECTIONS 06 – 07 · ACTIVITY &amp; MIND</span>
                  <h2 className={styles.panelTitle}>Fitness, Movement &amp; Mindfulness</h2>
                </div>
                {renderUpdatePill(3)}
              </div>

              {(data.exercise ||
                data.gym ||
                data.walking ||
                data.cardio ||
                data.yoga ||
                data.meditation ||
                data.otherSports) ? (
                <div className={styles.dataList}>
                  {data.exercise && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Regular Exercise</span>
                      <span className={styles.dataValue}>
                        <span className={data.exercise === "Yes" ? styles.valueTagGreen : styles.valueTagNeutral}>
                          {data.exercise}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.gym && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Gym</span>
                      <span className={styles.dataValue}>
                        <span className={data.gym === "Yes" ? styles.valueTagGreen : styles.valueTagNeutral}>
                          {data.gym === "Yes" && data.gymDays ? `Yes — ${data.gymDays}` : data.gym}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.walking && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Walking</span>
                      <span className={styles.dataValue}>
                        <span className={data.walking === "Yes" ? styles.valueTagGreen : styles.valueTagNeutral}>
                          {data.walking === "Yes" && data.walkingDuration ? `Yes — ${data.walkingDuration}` : data.walking}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.cardio && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Cardio</span>
                      <span className={styles.dataValue}>
                        <span className={data.cardio === "Yes" ? styles.valueTagGreen : styles.valueTagNeutral}>
                          {data.cardio === "Yes" && data.cardioType ? `Yes — ${data.cardioType}` : data.cardio}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.yoga && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Yoga</span>
                      <span className={styles.dataValue}>
                        <span className={data.yoga === "Yes" ? styles.valueTagGreen : styles.valueTagNeutral}>
                          {data.yoga === "Yes" && data.yogaDays ? `Yes — ${data.yogaDays}` : data.yoga}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.meditation && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Meditation</span>
                      <span className={styles.dataValue}>
                        <span className={data.meditation === "Yes" ? styles.valueTagGreen : styles.valueTagNeutral}>
                          {data.meditation === "Yes" && data.meditationFrequency
                            ? `Yes — ${data.meditationFrequency}`
                            : data.meditation}
                        </span>
                      </span>
                    </div>
                  )}

                  {data.otherSports && (
                    <div className={styles.dataItem}>
                      <span className={styles.dataLabel}>Other Activity / Sports</span>
                      <span className={styles.dataValue}>{data.otherSports}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className={styles.sectionMutedEmpty}>
                  No exercise or meditation responses added yet — click {renderInlineUpdateBtn(3)} to fill them.
                </p>
              )}
            </FadeUp>
          )}

          {/* CARD 5: Nutrition, Dietary Preferences & Meal Timings (Full Width) */}
          {isVisible("nutrition", hasNutritionData) && (
            <FadeUp as="section" className={`${styles.panelCard} ${styles.gridFullWidth}`}>
              <div className={styles.panelHeader}>
                <div className={`${styles.panelIcon} ${styles.iconEmerald}`}>
                  <Utensils size={20} />
                </div>
                <div className={styles.panelTitleWrap}>
                  <span className={styles.panelEyebrow}>SECTIONS 08 – 10 · NUTRITION &amp; SCHEDULE</span>
                  <h2 className={styles.panelTitle}>Food, Beverages &amp; Meal Timings</h2>
                </div>
                {renderUpdatePill(3)}
              </div>

              {(data.dietType ||
                data.foodAllergies ||
                data.veganDuration ||
                data.consumeTofu ||
                data.consumePlantProtein ||
                data.dislikedFoods ||
                (data.nonVegFoods && data.nonVegFoods.length > 0) ||
                data.avoidNonVegSpecificDays ||
                data.drinkTea ||
                data.drinkCoffee ||
                data.addSugar ||
                data.difficultyFixedTiming ||
                data.usualBreakfastTime ||
                data.usualLunchTime ||
                data.usualDinnerTime ||
                data.snacksBetweenMeals) ? (
                <>
                  <div className={styles.dataList}>
                    {data.dietType && (
                      <div className={styles.dataItem}>
                        <span className={styles.dataLabel}>Diet Preference</span>
                        <span className={styles.dataValue}>
                          <span className={styles.valueTagGreen}>
                            {data.dietType}
                            {data.dietType === "Other" && data.dietOtherDetails ? ` (${data.dietOtherDetails})` : ""}
                          </span>
                        </span>
                      </div>
                    )}

                    {data.veganDuration && (
                      <div className={styles.dataItem}>
                        <span className={styles.dataLabel}>Vegan Duration</span>
                        <span className={styles.dataValue}>{data.veganDuration}</span>
                      </div>
                    )}

                    {data.consumeTofu && (
                      <div className={styles.dataItem}>
                        <span className={styles.dataLabel}>Consumes Tofu</span>
                        <span className={styles.dataValue}>{data.consumeTofu}</span>
                      </div>
                    )}

                    {data.consumePlantProtein && (
                      <div className={styles.dataItem}>
                        <span className={styles.dataLabel}>Other Plant-Based Protein</span>
                        <span className={styles.dataValue}>
                          {data.consumePlantProtein === "Yes" && data.plantProteinDetails
                            ? `Yes — ${data.plantProteinDetails}`
                            : data.consumePlantProtein}
                        </span>
                      </div>
                    )}

                    {data.foodAllergies && (
                      <div className={styles.dataItem}>
                        <span className={styles.dataLabel}>Food Allergies</span>
                        <span className={styles.dataValue}>
                          {data.foodAllergies === "Yes" ? (
                            <span className={styles.valueTagAlert}>
                              <AlertTriangle size={12} style={{ marginRight: "4px" }} />
                              {data.allergiesDetails || "Yes"}
                            </span>
                          ) : (
                            <span className={styles.valueTagGreen}>No</span>
                          )}
                        </span>
                      </div>
                    )}

                    {data.dislikedFoods && (
                      <div className={styles.dataItem}>
                        <span className={styles.dataLabel}>Foods Avoided or Disliked</span>
                        <span className={styles.dataValue}>{data.dislikedFoods}</span>
                      </div>
                    )}

                    {data.nonVegFoods && data.nonVegFoods.length > 0 && (
                      <div className={styles.dataItem}>
                        <span className={styles.dataLabel}>Non-Veg Foods</span>
                        <span className={styles.dataValue}>
                          {data.nonVegFoods
                            .map((f) => (f === "Other" && data.nonVegOtherDetails ? `Other (${data.nonVegOtherDetails})` : f))
                            .join(", ")}
                        </span>
                      </div>
                    )}

                    {data.avoidNonVegSpecificDays && (
                      <div className={styles.dataItem}>
                        <span className={styles.dataLabel}>Avoid Non-Veg on Specific Days?</span>
                        <span className={styles.dataValue}>
                          {data.avoidNonVegSpecificDays === "Yes" && data.avoidNonVegDays?.length
                            ? `Yes — ${data.avoidNonVegDays.join(", ")}`
                            : data.avoidNonVegSpecificDays}
                        </span>
                      </div>
                    )}

                    {(data.drinkTea || data.drinkCoffee || data.addSugar) && (
                      <div className={styles.dataItem}>
                        <span className={styles.dataLabel}>
                          <Coffee size={14} />
                          Tea, Coffee &amp; Sugar
                        </span>
                        <span className={styles.dataValue}>
                          {[
                            data.drinkTea &&
                              `Tea: ${data.drinkTea === "Yes" && data.teaCups ? data.teaCups : data.drinkTea}`,
                            data.drinkCoffee &&
                              `Coffee: ${data.drinkCoffee === "Yes" && data.coffeeCups ? data.coffeeCups : data.drinkCoffee}`,
                            data.addSugar &&
                              `Sugar: ${data.addSugar === "Yes" && data.sugarAmount ? data.sugarAmount : data.addSugar}`,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </div>
                    )}

                    {data.difficultyFixedTiming && (
                      <div className={styles.dataItem}>
                        <span className={styles.dataLabel}>Difficulty with Fixed Meal Timing?</span>
                        <span className={styles.dataValue}>
                          {data.difficultyFixedTiming === "Yes" && data.difficultyTimingDetails
                            ? `Yes — ${data.difficultyTimingDetails}`
                            : data.difficultyFixedTiming}
                        </span>
                      </div>
                    )}
                  </div>

                  {(data.usualBreakfastTime ||
                    data.usualLunchTime ||
                    data.usualDinnerTime ||
                    data.convenientBreakfastTime ||
                    data.convenientLunchTime ||
                    data.convenientDinnerTime ||
                    data.snacksBetweenMeals) && (
                    <div style={{ marginTop: "18px" }}>
                      <span className={styles.panelEyebrow} style={{ marginBottom: "8px" }}>
                        MEAL TIMING &amp; CONVENIENCE
                      </span>
                      <div className={styles.mealTimingGrid}>
                        {(data.usualBreakfastTime || data.convenientBreakfastTime) && (
                          <div className={styles.mealTimingCard}>
                            <span className={styles.mealTimingTitle}>
                              <Sun size={14} />
                              Breakfast
                            </span>
                            <span className={styles.mealTimingTime}>
                              {data.usualBreakfastTime || data.convenientBreakfastTime}
                            </span>
                            {data.convenientBreakfastTime && (
                              <span className={styles.mealTimingConvenient}>
                                Convenient: {data.convenientBreakfastTime}
                              </span>
                            )}
                          </div>
                        )}

                        {(data.usualLunchTime || data.convenientLunchTime) && (
                          <div className={styles.mealTimingCard}>
                            <span className={styles.mealTimingTitle}>
                              <Sun size={14} />
                              Lunch
                            </span>
                            <span className={styles.mealTimingTime}>
                              {data.usualLunchTime || data.convenientLunchTime}
                            </span>
                            {data.convenientLunchTime && (
                              <span className={styles.mealTimingConvenient}>
                                Convenient: {data.convenientLunchTime}
                              </span>
                            )}
                          </div>
                        )}

                        {(data.usualDinnerTime || data.convenientDinnerTime) && (
                          <div className={styles.mealTimingCard}>
                            <span className={styles.mealTimingTitle}>
                              <Moon size={14} />
                              Dinner
                            </span>
                            <span className={styles.mealTimingTime}>
                              {data.usualDinnerTime || data.convenientDinnerTime}
                            </span>
                            {data.convenientDinnerTime && (
                              <span className={styles.mealTimingConvenient}>
                                Convenient: {data.convenientDinnerTime}
                              </span>
                            )}
                          </div>
                        )}

                        {data.snacksBetweenMeals && (
                          <div className={styles.mealTimingCard}>
                            <span className={styles.mealTimingTitle}>
                              <Apple size={14} />
                              Snacks
                            </span>
                            <span className={styles.mealTimingTime}>
                              {data.snacksBetweenMeals === "Yes"
                                ? data.snackTime || "Yes"
                                : data.snacksBetweenMeals}
                            </span>
                            {data.snacksBetweenMeals === "Yes" && data.snackTime && (
                              <span className={styles.mealTimingConvenient}>
                                Time: {data.snackTime}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className={styles.sectionMutedEmpty}>
                  No food, beverage, or meal timing responses added yet — click {renderInlineUpdateBtn(3)} to fill them.
                </p>
              )}
            </FadeUp>
          )}

          {/* CARD 6: Long-Term Wellness Targets & Program Scope */}
          {isVisible("goals") && (
            <FadeUp as="section" className={`${styles.panelCard} ${styles.gridFullWidth}`}>
              <div className={styles.panelHeader}>
                <div className={`${styles.panelIcon} ${styles.iconRose}`}>
                  <Sparkles size={20} />
                </div>
                <div className={styles.panelTitleWrap}>
                  <span className={styles.panelEyebrow}>SECTIONS 11 – 13 · HABITS, PLAN &amp; DECLARATION</span>
                  <h2 className={styles.panelTitle}>Diet Chart, Habits &amp; Verification</h2>
                </div>
                {renderUpdatePill(5)}
              </div>

              <div className={styles.dataList}>
                {data.recommendedPlan && (
                  <div
                    className={styles.detailsBlock}
                    style={{ background: "#ecfdf5", borderColor: "#a7f3d0", marginBottom: "8px" }}
                  >
                    <div className={styles.detailsBlockTitle} style={{ color: "#065f46" }}>
                      Recommended Plan · {data.recommendedPlan}
                    </div>
                    {data.recommendationReason && (
                      <p className={styles.detailsBlockText}>{data.recommendationReason}</p>
                    )}
                  </div>
                )}

                {data.mainGoal && (
                  <div className={styles.dataItem}>
                    <span className={styles.dataLabel}>Main Goal / Requirement</span>
                    <span className={styles.dataValue} style={{ color: "#166534", fontWeight: 700 }}>
                      {data.mainGoal}
                    </span>
                  </div>
                )}

                {(data.planRequired || data.planDuration) && (
                  <div className={styles.dataItem}>
                    <span className={styles.dataLabel}>Plan Required &amp; Duration</span>
                    <span className={styles.dataValue}>
                      <span className={styles.valueTagGreen}>
                        {[data.planRequired, data.planDuration].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </div>
                )}

                {(data.alcohol || data.tobacco || data.otherSubstances) && (
                  <div className={styles.dataItem}>
                    <span className={styles.dataLabel}>Alcohol, Tobacco &amp; Substances</span>
                    <span className={styles.dataValue}>
                      {[
                        data.alcohol && `Alcohol: ${data.alcohol}`,
                        data.tobacco && `Tobacco: ${data.tobacco}`,
                        data.otherSubstances && `Substances: ${data.otherSubstances}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </div>
                )}

                {data.additionalInfo && (
                  <div className={styles.detailsBlock}>
                    <div className={styles.detailsBlockTitle}>13. Additional Information</div>
                    <p className={styles.detailsBlockText}>{data.additionalInfo}</p>
                  </div>
                )}
              </div>

              {/* Sign-Off Verification Strip */}
              <div className={styles.signoffStrip} style={{ marginTop: "18px" }}>
                <div className={styles.signoffInfo}>
                  <div className={styles.signoffIcon}>
                    <ShieldCheck size={22} />
                  </div>
                  <div>
                    <h4 className={styles.signoffTitle}>Declaration Verified</h4>
                    <p className={styles.signoffSub}>
                      I confirm that the information provided above is accurate. Signature: <b>{data.signature || data.fullName || user?.name || "Client"}</b>
                      {data.declarationDate ? ` · Date: ${data.declarationDate}` : ""}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openEditAt(0)}
                  className={styles.btnActionSecondary}
                >
                  <RotateCcw size={14} />
                  <span>Update Any Response</span>
                </button>
              </div>
            </FadeUp>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
