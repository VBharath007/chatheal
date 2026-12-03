"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Printer,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { api, assessmentStorageKey } from "@/lib/api";
import { computeLocalPlanRecommendation } from "@/lib/planRecommendation";
import { printClientAssessmentPdf } from "@/lib/assessmentPdf";
import {
  assessmentConditions,
  normalizeAssessmentInitialData,
  sanitizeAssessmentConditionals,
} from "@/lib/assessmentConditionals";

const STEPS = [
  { num: "STEP 01", title: "1-2. Personal & Body" },
  { num: "STEP 02", title: "3-4. Work & Sleep" },
  { num: "STEP 03", title: "5-6. Health & Meditation" },
  { num: "STEP 04", title: "7-8. Exercise & Diet" },
  { num: "STEP 05", title: "9-11. Beverages, Meals & Habits" },
  { num: "STEP 06", title: "12-13. Chart & Declaration" },
];

const NON_VEG_OPTIONS = ["Chicken", "Fish", "Egg", "Mutton", "Other"];
const WEEK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
const HEALTH_CONDITION_OPTIONS = [
  { id: "pcod", label: "PCOD / PCOS" },
  { id: "thyroid", label: "Thyroid Imbalance" },
  { id: "diabetes", label: "Diabetes / Blood Sugar" },
  { id: "cholesterol", label: "Cholesterol / Heart" },
  { id: "fatty_liver", label: "Fatty Liver" },
  { id: "weight", label: "Weight & Stubborn Fat" },
  { id: "gut", label: "Gut Health & Bloating" },
  { id: "fatigue", label: "Fatigue / Low Energy" },
  { id: "hair_skin", label: "Hair Fall & Skin" },
  { id: "hypertension", label: "Hypertension / BP" },
  { id: "general", label: "None / General Vitality" },
];

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "11px 14px",
  borderRadius: "12px",
  border: "1px solid #d5e2d8",
  background: "#fbfdfb",
  color: "#16302b",
  fontSize: "14px",
  outline: "none",
  boxSizing: "border-box",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "12px",
  fontWeight: 700,
  color: "#2b4740",
  marginBottom: "6px",
};

function parseTimeToMinutes(raw?: string): { mins: number; hasMeridiem: boolean; hour: number } | null {
  const clean = String(raw || "").trim().toLowerCase();
  if (!clean) return null;
  const m = /^(\d{1,2})(?:[:.](\d{1,2}))?\s*(am|pm)?$/i.exec(clean);
  if (!m) return null;
  let hour = parseInt(m[1], 10);
  const minsPart = m[2] ? parseInt(m[2], 10) : 0;
  const meridiem = m[3]?.toLowerCase() || "";
  if (minsPart < 0 || minsPart > 59) return null;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    if (meridiem === "am") hour = hour === 12 ? 0 : hour;
    if (meridiem === "pm") hour = hour === 12 ? 12 : hour + 12;
  } else {
    if (hour < 0 || hour > 23) return null;
  }
  return { mins: hour * 60 + minsPart, hasMeridiem: Boolean(meridiem), hour };
}

function calculateSleepHours(sleepRaw?: string, wakeRaw?: string): string | null {
  const s = parseTimeToMinutes(sleepRaw);
  const w = parseTimeToMinutes(wakeRaw);
  if (!s || !w) return null;

  let sleepMins = s.mins;
  const wakeMins = w.mins;
  let diff = wakeMins - sleepMins;
  if (diff <= 0) diff += 24 * 60;

  // If user typed 10:30 -> 6:30 without AM/PM, treat bedtime as PM rather than 20h
  if (!s.hasMeridiem && !w.hasMeridiem && diff > 16 * 60 && s.hour >= 6 && s.hour <= 11) {
    sleepMins += 12 * 60;
    diff = wakeMins - sleepMins;
    if (diff <= 0) diff += 24 * 60;
  }

  const hrs = Math.round((diff / 60) * 100) / 100;
  return `${hrs} ${hrs === 1 ? "hour" : "hours"}`;
}

function SectionHeading({
  number,
  title,
  subtitle,
}: {
  number: string;
  title: string;
  subtitle?: string;
}) {
  return (
    <div
      style={{
        gridColumn: "1 / -1",
        marginTop: "8px",
        paddingBottom: "8px",
        borderBottom: "1px solid #e2eee5",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: "8px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <span
          style={{
            background: "#133c2e",
            color: "#ffffff",
            fontSize: "11px",
            fontWeight: 800,
            padding: "4px 10px",
            borderRadius: "999px",
            letterSpacing: "0.04em",
          }}
        >
          {number}
        </span>
        <h3
          style={{
            margin: 0,
            fontSize: "15px",
            fontWeight: 800,
            color: "#16302b",
            letterSpacing: "0.02em",
          }}
        >
          {title}
        </h3>
      </div>
      {subtitle && (
        <span style={{ fontSize: "12px", color: "#5c746e", fontWeight: 500 }}>
          {subtitle}
        </span>
      )}
    </div>
  );
}

function FieldBox({
  label,
  value,
  onChange,
  placeholder = "",
  type = "text",
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <input
        type={type}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={inputStyle}
      />
    </div>
  );
}

function SelectBox({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <select
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        style={inputStyle}
      >
        <option value="">Select...</option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    </div>
  );
}

function MultiChipField({
  label,
  options,
  selected,
  onToggle,
}: {
  label: string;
  options: { value: string; text: string }[];
  selected: string[];
  onToggle: (value: string) => void;
}) {
  return (
    <div style={{ gridColumn: "1 / -1" }}>
      <label style={labelStyle}>{label}</label>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        {options.map((opt) => {
          const active = selected.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onToggle(opt.value)}
              style={{
                padding: "8px 14px",
                borderRadius: "999px",
                fontSize: "12.5px",
                fontWeight: 600,
                cursor: "pointer",
                border: active ? "1.5px solid #133c2e" : "1px solid #d5e2d8",
                background: active ? "#133c2e" : "#fbfdfb",
                color: active ? "#ffffff" : "#2b4740",
                transition: "all 0.15s ease",
              }}
            >
              {opt.text}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ConditionalSlot({
  show,
  fullWidth = false,
  children,
}: {
  show: boolean;
  fullWidth?: boolean;
  children: React.ReactNode;
}) {
  if (!show) return null;
  return (
    <div
      style={{
        ...(fullWidth ? { gridColumn: "1 / -1" } : {}),
        borderLeft: "3px solid #10b981",
        background: "#f4fbf7",
        borderRadius: "12px",
        padding: "10px 12px",
      }}
    >
      {children}
    </div>
  );
}

export default function HealthAssessmentEditor({
  initialData,
  initialStep = 0,
  userName,
  userId,
  onSave,
  onCancel,
}: {
  initialData: Record<string, any>;
  initialStep?: number;
  userName?: string;
  userId?: string;
  onSave: (updated: Record<string, any>) => void;
  onCancel: () => void;
}) {
  const clampStep = (idx: number) =>
    Math.min(STEPS.length - 1, Math.max(0, Number.isFinite(idx) ? idx : 0));
  const [step, setStep] = useState(() => clampStep(initialStep));

  useEffect(() => {
    setStep(clampStep(initialStep));
  }, [initialStep]);
  const todayIso = new Date().toISOString().slice(0, 10);
  const normalizedInitial = normalizeAssessmentInitialData(initialData || {});
  const initialRecommendation = computeLocalPlanRecommendation(normalizedInitial);
  const resolvedRecommendedPlan =
    normalizedInitial?.recommendedPlan || initialRecommendation.recommendedPlan;
  const resolvedPlanRequired =
    normalizedInitial?.planRequired && normalizedInitial.planRequired !== "Diet Chart Only"
      ? normalizedInitial.planRequired
      : resolvedRecommendedPlan;
  const [form, setForm] = useState<Record<string, any>>({
    ...normalizedInitial,
    planRequired: resolvedPlanRequired,
    recommendedPlan: resolvedRecommendedPlan,
    recommendationReason:
      normalizedInitial?.recommendationReason || initialRecommendation.rationale,
    recommendationFocus:
      normalizedInitial?.recommendationFocus || initialRecommendation.focusHighlights,
    recommendationSource:
      normalizedInitial?.recommendationSource || initialRecommendation.source,
    fullName: normalizedInitial?.fullName || userName || "",
  });
  const [saving, setSaving] = useState(false);

  const liveRecommendation = computeLocalPlanRecommendation(form);
  const activeRecommendedPlan =
    form.recommendedPlan &&
    JSON.stringify(form.healthConditions || []) === JSON.stringify(initialData?.healthConditions || []) &&
    form.dietType === initialData?.dietType
      ? form.recommendedPlan
      : liveRecommendation.recommendedPlan;
  const activeRecommendedReason =
    activeRecommendedPlan === form.recommendedPlan && form.recommendationReason
      ? form.recommendationReason
      : liveRecommendation.rationale;

  const storageKey = assessmentStorageKey(userId);

  const persistDraft = (next: Record<string, any>) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {}
  };

  const set = (key: string, val: any) => {
    setForm((prev) => {
      const next = sanitizeAssessmentConditionals({ ...prev, [key]: val });
      persistDraft(next);
      return next;
    });
  };

  const toggleArrayValue = (key: string, val: string) => {
    const current = Array.isArray(form[key]) ? (form[key] as string[]) : [];
    const next = current.includes(val)
      ? current.filter((x) => x !== val)
      : [...current, val];
    set(key, next);
  };

  const handleSave = async () => {
    setSaving(true);
    const { planOptions: _removedPlanOptions, ...cleanForm } =
      sanitizeAssessmentConditionals(form);
    const updated = {
      ...cleanForm,
      recommendedPlan: activeRecommendedPlan,
      recommendationReason: activeRecommendedReason,
      planRequired:
        form.planRequired && form.planRequired !== "Diet Chart Only"
          ? form.planRequired
          : activeRecommendedPlan,
      declarationDate: form.declarationDate || (form.signature ? todayIso : ""),
      submittedAt: new Date().toISOString(),
    };
    persistDraft(updated);
    await api("/assessment", "PUT", updated).catch(() => {});
    setSaving(false);
    onSave(updated);
  };

  const pct = Math.round(((step + 1) / STEPS.length) * 100);
  const nonVegList = Array.isArray(form.nonVegFoods) ? form.nonVegFoods : [];
  const avoidDaysList = Array.isArray(form.avoidNonVegDays)
    ? form.avoidNonVegDays
    : [];
  const healthConditionsList = Array.isArray(form.healthConditions)
    ? form.healthConditions
    : [];

  return (
    <div
      style={{
        minHeight: "100%",
        background:
          "radial-gradient(circle at top center, #edf6ef 0%, #f6faf7 58%, #fafcfa 100%)",
        padding: "16px 14px 44px",
        boxSizing: "border-box",
      }}
    >
      <div style={{ maxWidth: "1020px", margin: "0 auto" }}>
        {/* Top Action Bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "10px",
            marginBottom: "24px",
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            style={{
              background: "#ffffff",
              border: "1px solid #d5e2d8",
              color: "#16302b",
              borderRadius: "999px",
              height: "38px",
              padding: "0 15px",
              fontSize: "12.5px",
              fontWeight: 650,
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
              whiteSpace: "nowrap",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(22, 48, 43, 0.05)",
            }}
          >
            <ArrowLeft size={14} />
            <span>Return to Profile</span>
          </button>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              onClick={() =>
                printClientAssessmentPdf(form, {
                  name: userName,
                })
              }
              style={{
                background: "#ffffff",
                border: "1px solid #d5e2d8",
                color: "#16302b",
                borderRadius: "999px",
                height: "36px",
                padding: "0 14px",
                fontSize: "12px",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                whiteSpace: "nowrap",
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(22, 48, 43, 0.04)",
              }}
              title="Download / Save filled assessment fields as PDF"
            >
              <Printer size={13} />
              <span>Save PDF</span>
            </button>
            <span
              style={{
                background: "linear-gradient(135deg, #e5f5ea 0%, #dcf2e6 100%)",
                border: "1px solid #bfe3cc",
                color: "#0b6653",
                borderRadius: "999px",
                height: "36px",
                padding: "0 14px",
                fontSize: "12px",
                fontWeight: 700,
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                whiteSpace: "nowrap",
              }}
            >
              <Sparkles size={13} />
              <span>13-Section Intake</span>
            </span>
          </div>
        </div>

        {/* Centered Editorial Header */}
        <div
          style={{
            textAlign: "center",
            marginBottom: "24px",
            padding: "4px 6px",
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              background: "#e4f3e8",
              border: "1px solid #cce6d5",
              color: "#0b6653",
              padding: "6px 14px",
              borderRadius: "999px",
              fontSize: "10.5px",
              fontWeight: 800,
              letterSpacing: "0.09em",
              textTransform: "uppercase",
              whiteSpace: "nowrap",
              marginBottom: "14px",
            }}
          >
            <ShieldCheck size={13} />
            <span>CLINICAL HEALTH &amp; DIET INTAKE</span>
          </span>
          <h1
            style={{
              margin: "0 auto",
              maxWidth: "620px",
              fontSize: "clamp(25px, 4.4vw, 38px)",
              fontWeight: 800,
              color: "#133c2e",
              lineHeight: 1.15,
              letterSpacing: "-0.022em",
            }}
          >
            Health, Lifestyle &amp; Diet Assessment
          </h1>
          <p
            style={{
              margin: "10px auto 0",
              maxWidth: "560px",
              fontSize: "13.5px",
              color: "#526862",
              lineHeight: 1.6,
            }}
          >
            Complete all 13 clinical assessment sections &amp; declaration below.
            Dietitian Sujitha C. uses these exact details to craft your bespoke
            diet chart.
          </p>
        </div>

        {/* Floating 6-Step Progress Card */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "20px",
            border: "1px solid #dfeae2",
            boxShadow: "0 12px 32px rgba(22, 48, 43, 0.05)",
            padding: "clamp(14px, 2.5vw, 20px)",
            marginBottom: "18px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
              gap: "8px",
              marginBottom: "14px",
            }}
          >
            {STEPS.map((s, idx) => {
              const active = step === idx;
              return (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => setStep(idx)}
                  style={{
                    textAlign: "left",
                    padding: "10px 12px",
                    borderRadius: "12px",
                    border: active
                      ? "1px solid #133c2e"
                      : "1px solid transparent",
                    background: active ? "#133c2e" : "transparent",
                    color: active ? "#ffffff" : "#16302b",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div
                    style={{
                      fontSize: "10px",
                      fontWeight: 700,
                      letterSpacing: "0.06em",
                      color: active ? "#a7f3d0" : "#64748b",
                      marginBottom: "2px",
                    }}
                  >
                    {s.num}
                  </div>
                  <div
                    style={{
                      fontSize: "12.5px",
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {s.title}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                flex: 1,
                minWidth: "180px",
                height: "6px",
                background: "#e8efe9",
                borderRadius: "999px",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${pct}%`,
                  height: "100%",
                  background: "linear-gradient(90deg, #0d7261, #10b981)",
                  borderRadius: "999px",
                  transition: "width 0.25s ease",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                fontSize: "12px",
                color: "#475569",
                fontWeight: 600,
              }}
            >
              <span>
                Stage {step + 1} of 6 &bull; {pct}%
              </span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  background: "#e6f4ea",
                  color: "#059669",
                  padding: "4px 10px",
                  borderRadius: "999px",
                  fontSize: "11px",
                  fontWeight: 700,
                }}
              >
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "50%",
                    background: "#10b981",
                  }}
                />
                Auto-saved draft
              </span>
            </div>
          </div>
        </div>

        {/* Form Card */}
        <div
          style={{
            background: "#ffffff",
            borderRadius: "20px",
            border: "1px solid #e1ebe3",
            boxShadow: "0 12px 32px rgba(22, 48, 43, 0.05)",
            padding: "26px 28px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "16px",
            }}
          >
            {step === 0 && (
              <>
                <SectionHeading number="1" title="PERSONAL DETAILS" />
                <FieldBox label="Name" value={form.fullName} onChange={(v) => set("fullName", v)} />
                <FieldBox label="Age" value={form.age} onChange={(v) => set("age", v)} placeholder="e.g. 28" />
                <FieldBox label="Date of Birth" value={form.dob} onChange={(v) => set("dob", v)} type="date" />
                <SelectBox
                  label="Blood Group"
                  value={form.bloodGroup}
                  onChange={(v) => set("bloodGroup", v)}
                  options={["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"]}
                />
                <FieldBox
                  label="Contact Number"
                  value={form.contactNumber}
                  onChange={(v) => set("contactNumber", v)}
                  placeholder="+91 9876543210"
                />

                <SectionHeading number="2" title="CURRENT BODY MEASUREMENTS" />
                <FieldBox label="Weight (kg)" value={form.weightKg} onChange={(v) => set("weightKg", v)} placeholder="e.g. 68" />
                <FieldBox label="Height (cm)" value={form.heightCm} onChange={(v) => set("heightCm", v)} placeholder="e.g. 170" />
                <FieldBox label="Waist (cm)" value={form.waistCm} onChange={(v) => set("waistCm", v)} placeholder="e.g. 82" />
                <FieldBox label="Hip (cm)" value={form.hipCm} onChange={(v) => set("hipCm", v)} placeholder="e.g. 96" />
                <FieldBox label="Chest (cm)" value={form.chestCm} onChange={(v) => set("chestCm", v)} placeholder="e.g. 94" />
                <FieldBox label="Arm (cm)" value={form.armCm} onChange={(v) => set("armCm", v)} placeholder="e.g. 30" />
                <FieldBox label="Thigh (cm)" value={form.thighCm} onChange={(v) => set("thighCm", v)} placeholder="e.g. 52" />
              </>
            )}

            {step === 1 && (
              <>
                <SectionHeading number="3" title="EDUCATION & WORK" />
                <FieldBox label="Education / Qualification" value={form.qualification} onChange={(v) => set("qualification", v)} placeholder="e.g. B.Tech / MBA" />
                <FieldBox label="Occupation" value={form.occupation} onChange={(v) => set("occupation", v)} placeholder="e.g. Software Engineer" />
                <SelectBox
                  label="Work Type"
                  value={form.workType}
                  onChange={(v) => set("workType", v)}
                  options={["Sitting", "Standing", "Physical", "Mixed"]}
                />
                <FieldBox label="Working Hours Per Day" value={form.workingHours} onChange={(v) => set("workingHours", v)} placeholder="e.g. 8-9 hours" />

                <SectionHeading number="4" title="SLEEP" />
                <FieldBox
                  label="Sleeping Time"
                  value={form.sleepTime}
                  onChange={(v) => {
                    setForm((prev) => {
                      const auto = calculateSleepHours(v, prev.wakeTime);
                      const next = {
                        ...prev,
                        sleepTime: v,
                        ...(auto ? { totalSleepHours: auto } : {}),
                      };
                      persistDraft(next);
                      return next;
                    });
                  }}
                  placeholder="e.g. 10:30 PM"
                />
                <FieldBox
                  label="Wake-up Time"
                  value={form.wakeTime}
                  onChange={(v) => {
                    setForm((prev) => {
                      const auto = calculateSleepHours(prev.sleepTime, v);
                      const next = {
                        ...prev,
                        wakeTime: v,
                        ...(auto ? { totalSleepHours: auto } : {}),
                      };
                      persistDraft(next);
                      return next;
                    });
                  }}
                  placeholder="e.g. 6:30 AM"
                />
                <FieldBox
                  label="Total Sleep Hours"
                  value={form.totalSleepHours}
                  onChange={(v) => set("totalSleepHours", v)}
                  placeholder="Auto-calculated (e.g. 8 hours)"
                />
                <SelectBox
                  label="Do you fall asleep immediately?"
                  value={form.fallAsleepImmediately}
                  onChange={(v) => set("fallAsleepImmediately", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.fallAsleepDuration(form)}>
                  <FieldBox
                    label="How long does it take to fall asleep?"
                    value={form.fallAsleepDuration}
                    onChange={(v) => set("fallAsleepDuration", v)}
                    placeholder="e.g. 20-30 mins"
                  />
                </ConditionalSlot>
                <SelectBox
                  label="Do you wake up during the night?"
                  value={form.wakeDuringNight}
                  onChange={(v) => set("wakeDuringNight", v)}
                  options={["Yes", "No"]}
                />
                <SelectBox
                  label="Do you feel refreshed after waking?"
                  value={form.refreshedAfterWaking}
                  onChange={(v) => set("refreshedAfterWaking", v)}
                  options={["Yes", "No", "Sometimes"]}
                />
              </>
            )}

            {step === 2 && (
              <>
                <SectionHeading number="5" title="HEALTH" />
                <SelectBox
                  label="Taking any medicines or supplements?"
                  value={form.takingMedicines}
                  onChange={(v) => set("takingMedicines", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.medicinesDetails(form)}>
                  <FieldBox
                    label="Please mention medicines / supplements"
                    value={form.medicinesDetails}
                    onChange={(v) => set("medicinesDetails", v)}
                    placeholder="Thyroid, Vitamin D, etc."
                  />
                </ConditionalSlot>
                <SelectBox
                  label="Constipation problem?"
                  value={form.constipation}
                  onChange={(v) => set("constipation", v)}
                  options={["Yes", "No"]}
                />
                <SelectBox
                  label="Irregular periods?"
                  value={form.irregularPeriods}
                  onChange={(v) => set("irregularPeriods", v)}
                  options={["Yes", "No", "Not Applicable"]}
                />
                <SelectBox
                  label="Any previous surgeries?"
                  value={form.surgeries}
                  onChange={(v) => set("surgeries", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.surgeriesDetails(form)}>
                  <FieldBox
                    label="Please mention surgery details"
                    value={form.surgeriesDetails}
                    onChange={(v) => set("surgeriesDetails", v)}
                    placeholder="Details & year"
                  />
                </ConditionalSlot>
                <SelectBox
                  label="Any joint or body pain?"
                  value={form.jointOrBodyPain}
                  onChange={(v) => set("jointOrBodyPain", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.painDetails(form)}>
                  <FieldBox
                    label="Please specify joint / body pain"
                    value={form.painDetails}
                    onChange={(v) => set("painDetails", v)}
                    placeholder="Knee, lower back, shoulder..."
                  />
                </ConditionalSlot>
                <div style={{ gridColumn: "1 / -1" }}>
                  <FieldBox
                    label="Any other health concerns"
                    value={form.otherHealthConcerns}
                    onChange={(v) => set("otherHealthConcerns", v)}
                    placeholder="PCOS, Thyroid, Diabetes, Fatty Liver, Acidity, etc."
                  />
                </div>
                <MultiChipField
                  label="Health Background Conditions (select any that apply)"
                  options={HEALTH_CONDITION_OPTIONS.map((c) => ({
                    value: c.id,
                    text: c.label,
                  }))}
                  selected={healthConditionsList}
                  onToggle={(val) => toggleArrayValue("healthConditions", val)}
                />

                <SectionHeading number="6" title="MEDITATION" />
                <SelectBox
                  label="Do you practice meditation?"
                  value={form.meditation}
                  onChange={(v) => set("meditation", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.meditationFrequency(form)}>
                  <FieldBox
                    label="How often do you practice meditation?"
                    value={form.meditationFrequency}
                    onChange={(v) => set("meditationFrequency", v)}
                    placeholder="e.g. Daily 15 mins / 3 times a week"
                  />
                </ConditionalSlot>
              </>
            )}

            {step === 3 && (
              <>
                <SectionHeading number="7" title="EXERCISE & PHYSICAL ACTIVITY" />
                <SelectBox
                  label="Do you exercise?"
                  value={form.exercise}
                  onChange={(v) => set("exercise", v)}
                  options={["Yes", "No"]}
                />
                {assessmentConditions.exerciseDetails(form) && (
                  <>
                    <SelectBox
                      label="Gym?"
                      value={form.gym}
                      onChange={(v) => set("gym", v)}
                      options={["Yes", "No"]}
                    />
                    <ConditionalSlot show={assessmentConditions.gymDays(form)}>
                      <FieldBox
                        label="Gym Days per week"
                        value={form.gymDays}
                        onChange={(v) => set("gymDays", v)}
                        placeholder="e.g. 4 days"
                      />
                    </ConditionalSlot>
                    <SelectBox
                      label="Walking?"
                      value={form.walking}
                      onChange={(v) => set("walking", v)}
                      options={["Yes", "No"]}
                    />
                    <ConditionalSlot show={assessmentConditions.walkingDuration(form)}>
                      <FieldBox
                        label="Walking Duration"
                        value={form.walkingDuration}
                        onChange={(v) => set("walkingDuration", v)}
                        placeholder="e.g. 30 mins"
                      />
                    </ConditionalSlot>
                    <SelectBox
                      label="Cardio?"
                      value={form.cardio}
                      onChange={(v) => set("cardio", v)}
                      options={["Yes", "No"]}
                    />
                    <ConditionalSlot show={assessmentConditions.cardioType(form)}>
                      <FieldBox
                        label="Cardio Type"
                        value={form.cardioType}
                        onChange={(v) => set("cardioType", v)}
                        placeholder="Running, Cycling, Swimming"
                      />
                    </ConditionalSlot>
                    <SelectBox
                      label="Yoga?"
                      value={form.yoga}
                      onChange={(v) => set("yoga", v)}
                      options={["Yes", "No"]}
                    />
                    <ConditionalSlot show={assessmentConditions.yogaDays(form)}>
                      <FieldBox
                        label="Yoga Days per week"
                        value={form.yogaDays}
                        onChange={(v) => set("yogaDays", v)}
                        placeholder="e.g. 3 days"
                      />
                    </ConditionalSlot>
                    <FieldBox
                      label="Other physical activity / sports"
                      value={form.otherSports}
                      onChange={(v) => set("otherSports", v)}
                      placeholder="Badminton, Swimming, etc."
                    />
                  </>
                )}

                <SectionHeading number="8" title="FOOD & DIET" />
                <SelectBox
                  label="Any food allergies?"
                  value={form.foodAllergies}
                  onChange={(v) => set("foodAllergies", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.allergiesDetails(form)}>
                  <FieldBox
                    label="Please mention food allergies"
                    value={form.allergiesDetails}
                    onChange={(v) => set("allergiesDetails", v)}
                    placeholder="Nuts, Lactose, Gluten, Shellfish..."
                  />
                </ConditionalSlot>
                <SelectBox
                  label="Diet"
                  value={form.dietType}
                  onChange={(v) => set("dietType", v)}
                  options={["Vegetarian", "Non-Vegetarian", "Eggetarian", "Vegan", "Other"]}
                />
                <ConditionalSlot show={assessmentConditions.dietOtherDetails(form)}>
                  <FieldBox
                    label="Specify Other Diet"
                    value={form.dietOtherDetails}
                    onChange={(v) => set("dietOtherDetails", v)}
                    placeholder="e.g. Jain, Pescatarian"
                  />
                </ConditionalSlot>
                <ConditionalSlot show={assessmentConditions.veganDuration(form)}>
                  <FieldBox
                    label="How long have you followed a vegan diet?"
                    value={form.veganDuration}
                    onChange={(v) => set("veganDuration", v)}
                    placeholder="e.g. 2 years"
                  />
                </ConditionalSlot>
                <SelectBox
                  label="Do you consume tofu?"
                  value={form.consumeTofu}
                  onChange={(v) => set("consumeTofu", v)}
                  options={["Yes", "No"]}
                />
                <SelectBox
                  label="Do you consume other plant-based protein foods?"
                  value={form.consumePlantProtein}
                  onChange={(v) => set("consumePlantProtein", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.plantProteinDetails(form)}>
                  <FieldBox
                    label="Please mention plant-based proteins"
                    value={form.plantProteinDetails}
                    onChange={(v) => set("plantProteinDetails", v)}
                    placeholder="Soy chunks, Tempeh, Lentils, Pea protein..."
                  />
                </ConditionalSlot>
                {assessmentConditions.nonVegSection(form) && (
                  <>
                    <MultiChipField
                      label="Non-veg foods you eat (Chicken / Fish / Egg / Mutton / Other)"
                      options={NON_VEG_OPTIONS.map((o) => ({ value: o, text: o }))}
                      selected={nonVegList}
                      onToggle={(val) => toggleArrayValue("nonVegFoods", val)}
                    />
                    <ConditionalSlot show={assessmentConditions.nonVegOtherDetails(form)}>
                      <FieldBox
                        label="Specify other non-veg foods"
                        value={form.nonVegOtherDetails}
                        onChange={(v) => set("nonVegOtherDetails", v)}
                        placeholder="Prawns, Crab, etc."
                      />
                    </ConditionalSlot>
                    <SelectBox
                      label="Do you avoid non-veg on specific days?"
                      value={form.avoidNonVegSpecificDays}
                      onChange={(v) => set("avoidNonVegSpecificDays", v)}
                      options={["Yes", "No"]}
                    />
                    <ConditionalSlot
                      show={assessmentConditions.avoidNonVegDays(form)}
                      fullWidth
                    >
                      <MultiChipField
                        label="Which days do you avoid non-veg?"
                        options={WEEK_DAYS.map((d) => ({ value: d, text: d }))}
                        selected={avoidDaysList}
                        onToggle={(val) => toggleArrayValue("avoidNonVegDays", val)}
                      />
                    </ConditionalSlot>
                  </>
                )}
                <div style={{ gridColumn: "1 / -1" }}>
                  <FieldBox
                    label="Foods you avoid or dislike"
                    value={form.dislikedFoods}
                    onChange={(v) => set("dislikedFoods", v)}
                    placeholder="Bitter gourd, brinjal, mushrooms..."
                  />
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <SectionHeading number="9" title="TEA & COFFEE" />
                <SelectBox
                  label="Do you drink tea?"
                  value={form.drinkTea}
                  onChange={(v) => set("drinkTea", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.teaCups(form)}>
                  <FieldBox
                    label="How many cups of tea per day?"
                    value={form.teaCups}
                    onChange={(v) => set("teaCups", v)}
                    placeholder="e.g. 2 cups"
                  />
                </ConditionalSlot>
                <SelectBox
                  label="Do you drink coffee?"
                  value={form.drinkCoffee}
                  onChange={(v) => set("drinkCoffee", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.coffeeCups(form)}>
                  <FieldBox
                    label="How many cups of coffee per day?"
                    value={form.coffeeCups}
                    onChange={(v) => set("coffeeCups", v)}
                    placeholder="e.g. 1 cup"
                  />
                </ConditionalSlot>
                <SelectBox
                  label="Do you add sugar?"
                  value={form.addSugar}
                  onChange={(v) => set("addSugar", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.sugarAmount(form)}>
                  <FieldBox
                    label="Approximately how much sugar per cup?"
                    value={form.sugarAmount}
                    onChange={(v) => set("sugarAmount", v)}
                    placeholder="e.g. 1 tsp / half tsp"
                  />
                </ConditionalSlot>

                <SectionHeading number="10" title="MEAL TIMING & CONVENIENCE" />
                <FieldBox label="Usual breakfast time" value={form.usualBreakfastTime} onChange={(v) => set("usualBreakfastTime", v)} placeholder="e.g. 8:30 AM" />
                <FieldBox label="Usual lunch time" value={form.usualLunchTime} onChange={(v) => set("usualLunchTime", v)} placeholder="e.g. 1:30 PM" />
                <FieldBox label="Usual dinner time" value={form.usualDinnerTime} onChange={(v) => set("usualDinnerTime", v)} placeholder="e.g. 8:00 PM" />
                <SelectBox
                  label="Do you usually have snacks between meals?"
                  value={form.snacksBetweenMeals}
                  onChange={(v) => set("snacksBetweenMeals", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.snackTime(form)}>
                  <FieldBox
                    label="What time do you have snacks?"
                    value={form.snackTime}
                    onChange={(v) => set("snackTime", v)}
                    placeholder="e.g. 11:00 AM / 4:30 PM"
                  />
                </ConditionalSlot>
                <FieldBox label="Most convenient time for breakfast" value={form.convenientBreakfastTime} onChange={(v) => set("convenientBreakfastTime", v)} placeholder="e.g. 8:30 AM" />
                <FieldBox label="Most convenient time for lunch" value={form.convenientLunchTime} onChange={(v) => set("convenientLunchTime", v)} placeholder="e.g. 1:30 PM" />
                <FieldBox label="Most convenient time for dinner" value={form.convenientDinnerTime} onChange={(v) => set("convenientDinnerTime", v)} placeholder="e.g. 8:00 PM" />
                <SelectBox
                  label="Any difficulty following a fixed meal timing?"
                  value={form.difficultyFixedTiming}
                  onChange={(v) => set("difficultyFixedTiming", v)}
                  options={["Yes", "No"]}
                />
                <ConditionalSlot show={assessmentConditions.difficultyTimingDetails(form)}>
                  <FieldBox
                    label="Please explain timing difficulty"
                    value={form.difficultyTimingDetails}
                    onChange={(v) => set("difficultyTimingDetails", v)}
                    placeholder="Shift work, travel, meetings..."
                  />
                </ConditionalSlot>

                <SectionHeading number="11" title="ALCOHOL & OTHER SUBSTANCES" />
                <SelectBox
                  label="Alcohol"
                  value={form.alcohol}
                  onChange={(v) => set("alcohol", v)}
                  options={["Yes", "No", "Occasionally"]}
                />
                <SelectBox
                  label="Tobacco / Nicotine"
                  value={form.tobacco}
                  onChange={(v) => set("tobacco", v)}
                  options={["Yes", "No", "Occasionally"]}
                />
                <SelectBox
                  label="Recreational or non-prescribed drugs/substances"
                  value={form.otherSubstances}
                  onChange={(v) => set("otherSubstances", v)}
                  options={["Yes", "No", "Occasionally"]}
                />
              </>
            )}

            {step === 5 && (
              <>
                <SectionHeading
                  number="12"
                  title="DIET CHART"
                  subtitle="Auto-matched from your assessment selections"
                />
                <div
                  style={{
                    gridColumn: "1 / -1",
                    background: "linear-gradient(135deg, #ecfdf5 0%, #f0f9ff 100%)",
                    border: "1.5px solid #a7f3d0",
                    borderRadius: "14px",
                    padding: "14px 16px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: "10px",
                  }}
                >
                  <div style={{ flex: "1 1 260px" }}>
                    <div
                      style={{
                        fontSize: "11px",
                        fontWeight: 800,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                        color: "#065f46",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                      }}
                    >
                      <Sparkles size={12} /> Recommended Plan
                      {form.recommendationSource ? ` · ${form.recommendationSource}` : ""}
                    </div>
                    <div style={{ fontSize: "17px", fontWeight: 800, color: "#133c2e", marginTop: "3px" }}>
                      {activeRecommendedPlan}
                    </div>
                    <div style={{ fontSize: "12.5px", color: "#334155", marginTop: "3px", lineHeight: 1.45 }}>
                      {activeRecommendedReason}
                    </div>
                  </div>
                  {form.planRequired !== activeRecommendedPlan && (
                    <button
                      type="button"
                      onClick={() => set("planRequired", activeRecommendedPlan)}
                      style={{
                        padding: "8px 14px",
                        borderRadius: "999px",
                        border: "none",
                        background: "#133c2e",
                        color: "#ffffff",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Use Recommended Plan
                    </button>
                  )}
                </div>
                <SelectBox
                  label="Plan required"
                  value={form.planRequired}
                  onChange={(v) => set("planRequired", v)}
                  options={[
                    "Weight Loss Plan",
                    "Hormone Balance Plan",
                    "Gut Health Plan",
                    "Therapeutic Nutrition Plan",
                    "Muscle Gain Plan",
                    "Weight Loss + Gut Health Plan",
                    "Complete Wellness Plan",
                    "Custom Diet & Nutrition Plan",
                    "Diet Chart Only",
                  ]}
                />
                <SelectBox
                  label="Duration"
                  value={form.planDuration}
                  onChange={(v) => set("planDuration", v)}
                  options={["6 Months", "1 Year"]}
                />
                <div style={{ gridColumn: "1 / -1" }}>
                  <FieldBox
                    label="Main goal / requirement"
                    value={form.mainGoal}
                    onChange={(v) => set("mainGoal", v)}
                    placeholder="Weight loss, hormone balance, gut reset, muscle tone..."
                  />
                </div>

                <SectionHeading number="13" title="ADDITIONAL INFORMATION" />
                <div style={{ gridColumn: "1 / -1" }}>
                  <label style={labelStyle}>Anything else you would like to share</label>
                  <textarea
                    rows={3}
                    value={form.additionalInfo || ""}
                    onChange={(e) => set("additionalInfo", e.target.value)}
                    placeholder="Share any travel schedule, fasting routines, or special notes..."
                    style={inputStyle}
                  />
                </div>

                <SectionHeading number="DECLARATION" title="DECLARATION" />
                <div
                  style={{
                    gridColumn: "1 / -1",
                    background: "#f2f8f4",
                    border: "1px solid #cce3d4",
                    borderRadius: "14px",
                    padding: "14px 16px",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "10px",
                  }}
                >
                  <input
                    id="declaration-confirm"
                    type="checkbox"
                    checked={Boolean(form.declarationConfirmed ?? true)}
                    onChange={(e) => set("declarationConfirmed", e.target.checked)}
                    style={{ marginTop: "3px", width: "16px", height: "16px", accentColor: "#133c2e" }}
                  />
                  <label
                    htmlFor="declaration-confirm"
                    style={{ fontSize: "13.5px", color: "#16302b", fontWeight: 600, cursor: "pointer" }}
                  >
                    I confirm that the information provided above is accurate to the best of my knowledge.
                  </label>
                </div>
                <FieldBox
                  label="Signature"
                  value={form.signature}
                  onChange={(v) => set("signature", v)}
                  placeholder="Type your full name as signature"
                />
                <FieldBox
                  label="Date"
                  value={form.declarationDate}
                  onChange={(v) => set("declarationDate", v)}
                  type="date"
                />
              </>
            )}
          </div>

          {/* Footer Navigation */}
          <div
            style={{
              marginTop: "24px",
              paddingTop: "18px",
              borderTop: "1px solid #eef4ef",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              style={{
                padding: "10px 18px",
                borderRadius: "999px",
                border: "1px solid #d5e2d8",
                background: "#ffffff",
                color: step === 0 ? "#94a3b8" : "#16302b",
                fontWeight: 700,
                fontSize: "13px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                whiteSpace: "nowrap",
                flex: "1 1 120px",
                cursor: step === 0 ? "not-allowed" : "pointer",
              }}
            >
              <ArrowLeft size={15} />
              Previous
            </button>

            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                style={{
                  padding: "10px 18px",
                  borderRadius: "999px",
                  border: "none",
                  background: "#133c2e",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "13px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  whiteSpace: "nowrap",
                  flex: "1 1 130px",
                  cursor: "pointer",
                }}
              >
                Next Step
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                style={{
                  padding: "10px 18px",
                  borderRadius: "999px",
                  border: "none",
                  background: "#0d7261",
                  color: "#ffffff",
                  fontWeight: 700,
                  fontSize: "13px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  whiteSpace: "nowrap",
                  flex: "1 1 160px",
                  cursor: "pointer",
                }}
              >
                <CheckCircle2 size={15} />
                {saving ? "Saving..." : "Save & Sync Assessment"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
