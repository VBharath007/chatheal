import { sanitizeAssessmentConditionals } from "./assessmentConditionals";

export interface PdfField {
  label: string;
  value: string;
  wide?: boolean;
}

export interface PdfSection {
  id: string;
  num: string;
  title: string;
  fields: PdfField[];
}

const CONDITION_MAP: Record<string, string> = {
  pcod: "PCOD / PCOS",
  thyroid: "Thyroid Imbalance",
  diabetes: "Diabetes / Blood Sugar",
  cholesterol: "Cholesterol / Heart",
  fatty_liver: "Fatty Liver",
  weight: "Weight & Stubborn Fat",
  gut: "Gut Health & Bloating",
  fatigue: "Fatigue / Low Energy",
  hair_skin: "Hair Fall & Skin Concerns",
  hypertension: "Hypertension / BP",
  general: "None / General Vitality",
  other: "Other Condition",
};

const GOAL_MAP: Record<string, string> = {
  fat_loss: "Targeted Weight & Fat Loss",
  muscle_tone: "Lean Toning & Strength",
  hormone_balance: "Hormonal Balance & Peace",
  gut_reset: "Gut Reset & Bloat Relief",
  restorative_sleep: "Restorative Sleep & Rejuvenation",
  disease_reversal: "Metabolic Disease Reversal",
  glowing_skin: "Glowing Skin & Vitality",
};

const DIET_MAP: Record<string, string> = {
  veg: "Vegetarian",
  non_veg: "Non-Vegetarian",
  eggetarian: "Eggetarian",
  vegan: "Vegan",
  jain: "Jain / Sattvic",
};

const hasVal = (v: unknown): boolean => {
  if (Array.isArray(v)) return v.length > 0;
  return String(v ?? "").trim().length > 0;
};

const str = (v: unknown): string => String(v ?? "").trim();

const joinChoice = (choice: unknown, detail?: unknown): string => {
  const c = str(choice);
  const d = str(detail);
  if (c && d) return `${c} — ${d}`;
  return c || d;
};

const escHtml = (v: string): string =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export function buildFilledAssessmentSections(
  rawInput: Record<string, any> = {},
  meta?: { name?: string; email?: string; goalCalories?: number },
): {
  sections: PdfSection[];
  kpis: { label: string; value: string }[];
  clientName: string;
  clientEmail: string;
} {
  const a = sanitizeAssessmentConditionals(rawInput);
  const fieldsOf = (list: (PdfField | null | false | undefined)[]): PdfField[] =>
    list.filter((x): x is PdfField => Boolean(x && hasVal(x.value)));

  const field = (label: string, value: string, wide = false): PdfField | null =>
    hasVal(value) ? { label, value: value.trim(), wide } : null;

  const clientName = str(a.fullName) || str(meta?.name) || "Client";
  const clientEmail = str(a.email) || str(meta?.email);

  const w = parseFloat(str(a.weightKg) || "0");
  const h = parseFloat(str(a.heightCm) || "0");
  const bmiNum = w > 0 && h > 0 ? parseFloat((w / Math.pow(h / 100, 2)).toFixed(1)) : null;
  const bmiLabel =
    bmiNum === null
      ? ""
      : bmiNum < 18.5
        ? "Underweight"
        : bmiNum <= 24.9
          ? "Healthy Weight"
          : bmiNum <= 29.9
            ? "Overweight"
            : "Obese";

  const waist = parseFloat(str(a.waistCm) || "0");
  const hip = parseFloat(str(a.hipCm) || "0");
  const whr = waist > 0 && hip > 0 ? (waist / hip).toFixed(2) : "";

  const conditionText = Array.isArray(a.healthConditions) && a.healthConditions.length
    ? a.healthConditions
        .map((c: string) => CONDITION_MAP[c] || c)
        .filter(Boolean)
        .join(", ")
    : "";

  const goalsText = Array.isArray(a.wellnessGoals) && a.wellnessGoals.length
    ? a.wellnessGoals
        .map((g: string) => GOAL_MAP[g] || g)
        .filter(Boolean)
        .join(", ")
    : "";

  const nonVegText = Array.isArray(a.nonVegFoods) && a.nonVegFoods.length
    ? a.nonVegFoods
        .map((f: string) =>
          f === "Other" && hasVal(a.nonVegOtherDetails)
            ? `Other (${str(a.nonVegOtherDetails)})`
            : f,
        )
        .join(", ")
    : "";

  const avoidDaysText =
    Array.isArray(a.avoidNonVegDays) && a.avoidNonVegDays.length
      ? a.avoidNonVegDays.join(", ")
      : "";

  const dietRaw = str(a.dietType);
  const dietDisplay = dietRaw
    ? joinChoice(DIET_MAP[dietRaw.toLowerCase()] || dietRaw, a.dietOtherDetails)
    : "";

  const rawSections: PdfSection[] = [
    {
      id: "personal",
      num: "01",
      title: "1. PERSONAL DETAILS",
      fields: fieldsOf([
        field("Name", str(a.fullName) || str(meta?.name)),
        field("Age", hasVal(a.age) ? `${str(a.age)} years` : ""),
        field("Date of Birth", str(a.dob)),
        field("Gender", str(a.gender)),
        field("Blood Group", str(a.bloodGroup)),
        field("Contact Number", str(a.contactNumber)),
        field("Email", clientEmail),
      ]),
    },
    {
      id: "body",
      num: "02",
      title: "2. CURRENT BODY MEASUREMENTS",
      fields: fieldsOf([
        field("Weight (kg)", hasVal(a.weightKg) ? `${str(a.weightKg)} kg` : ""),
        field(
          "Height (cm)",
          str(a.heightDisplay) || (hasVal(a.heightCm) ? `${str(a.heightCm)} cm` : ""),
        ),
        field("Calculated BMI", bmiNum !== null ? `${bmiNum} (${bmiLabel})` : ""),
        field("Waist (cm)", hasVal(a.waistCm) ? `${str(a.waistCm)} cm` : ""),
        field("Hip (cm)", hasVal(a.hipCm) ? `${str(a.hipCm)} cm` : ""),
        field("Waist-to-Hip Ratio", whr),
        field("Chest (cm)", hasVal(a.chestCm) ? `${str(a.chestCm)} cm` : ""),
        field("Arm (cm)", hasVal(a.armCm) ? `${str(a.armCm)} cm` : ""),
        field("Thigh (cm)", hasVal(a.thighCm) ? `${str(a.thighCm)} cm` : ""),
      ]),
    },
    {
      id: "work",
      num: "03",
      title: "3. EDUCATION & WORK",
      fields: fieldsOf([
        field("Education / Qualification", str(a.qualification)),
        field("Occupation", str(a.occupation)),
        field("Work Type", str(a.workType)),
        field("Working Hours Per Day", str(a.workingHours)),
      ]),
    },
    {
      id: "sleep",
      num: "04",
      title: "4. SLEEP",
      fields: fieldsOf([
        field("Sleeping Time", str(a.sleepTime)),
        field("Wake-up Time", str(a.wakeTime)),
        field("Total Sleep Hours", str(a.totalSleepHours)),
        field(
          "Fall Asleep Immediately?",
          joinChoice(a.fallAsleepImmediately, a.fallAsleepDuration),
        ),
        field("Wake Up During the Night?", str(a.wakeDuringNight)),
        field("Feel Refreshed After Waking?", str(a.refreshedAfterWaking)),
      ]),
    },
    {
      id: "health",
      num: "05",
      title: "5. HEALTH",
      fields: fieldsOf([
        field(
          "Medicines or Supplements?",
          joinChoice(a.takingMedicines, a.medicinesDetails),
        ),
        field("Constipation Problem?", str(a.constipation)),
        field("Irregular Periods?", str(a.irregularPeriods)),
        field("Previous Surgeries?", joinChoice(a.surgeries, a.surgeriesDetails)),
        field("Joint or Body Pain?", joinChoice(a.jointOrBodyPain, a.painDetails)),
        field("Health Background Conditions", conditionText, true),
        field(
          "Other Health Concerns",
          str(a.otherHealthConcerns) || str(a.otherCondition),
          true,
        ),
      ]),
    },
    {
      id: "meditation",
      num: "06",
      title: "6. MEDITATION",
      fields: fieldsOf([
        field("Practice Meditation?", joinChoice(a.meditation, a.meditationFrequency), true),
      ]),
    },
    {
      id: "exercise",
      num: "07",
      title: "7. EXERCISE & PHYSICAL ACTIVITY",
      fields: fieldsOf([
        field("Do You Exercise?", str(a.exercise)),
        field("Gym?", joinChoice(a.gym, a.gymDays)),
        field("Walking?", joinChoice(a.walking, a.walkingDuration)),
        field("Cardio?", joinChoice(a.cardio, a.cardioType)),
        field("Yoga?", joinChoice(a.yoga, a.yogaDays)),
        field("Other Physical Activity / Sports", str(a.otherSports)),
      ]),
    },
    {
      id: "food",
      num: "08",
      title: "8. FOOD & DIET",
      fields: fieldsOf([
        field("Food Allergies?", joinChoice(a.foodAllergies, a.allergiesDetails)),
        field("Diet", dietDisplay),
        field("Vegan Diet Duration", str(a.veganDuration)),
        field("Consume Tofu?", str(a.consumeTofu)),
        field(
          "Other Plant-Based Protein Foods?",
          joinChoice(a.consumePlantProtein, a.plantProteinDetails),
        ),
        field("Non-Veg Foods", nonVegText),
        field(
          "Avoid Non-Veg on Specific Days?",
          joinChoice(a.avoidNonVegSpecificDays, avoidDaysText),
        ),
        field("Foods Avoided or Disliked", str(a.dislikedFoods), true),
      ]),
    },
    {
      id: "tea_coffee",
      num: "09",
      title: "9. TEA & COFFEE",
      fields: fieldsOf([
        field("Drink Tea?", joinChoice(a.drinkTea, a.teaCups)),
        field("Drink Coffee?", joinChoice(a.drinkCoffee, a.coffeeCups)),
        field("Add Sugar?", joinChoice(a.addSugar, a.sugarAmount)),
      ]),
    },
    {
      id: "meals",
      num: "10",
      title: "10. MEAL TIMING & CONVENIENCE",
      fields: fieldsOf([
        field("Usual Breakfast Time", str(a.usualBreakfastTime)),
        field("Usual Lunch Time", str(a.usualLunchTime)),
        field("Usual Dinner Time", str(a.usualDinnerTime)),
        field(
          "Snacks Between Meals?",
          joinChoice(a.snacksBetweenMeals, a.snackTime),
        ),
        field("Convenient Breakfast Time", str(a.convenientBreakfastTime)),
        field("Convenient Lunch Time", str(a.convenientLunchTime)),
        field("Convenient Dinner Time", str(a.convenientDinnerTime)),
        field(
          "Difficulty Following Fixed Meal Timing?",
          joinChoice(a.difficultyFixedTiming, a.difficultyTimingDetails),
          true,
        ),
      ]),
    },
    {
      id: "substances",
      num: "11",
      title: "11. ALCOHOL & OTHER SUBSTANCES",
      fields: fieldsOf([
        field("Alcohol", str(a.alcohol)),
        field("Tobacco / Nicotine", str(a.tobacco)),
        field("Recreational / Non-Prescribed Substances", str(a.otherSubstances)),
      ]),
    },
    {
      id: "diet_chart",
      num: "12",
      title: "12. DIET CHART",
      fields: fieldsOf([
        field(
          "Recommended Plan",
          joinChoice(a.recommendedPlan, a.recommendationReason),
          true,
        ),
        field("Plan Required", str(a.planRequired)),
        field("Duration", str(a.planDuration)),
        field("Wellness Goals", goalsText, true),
        field("Main Goal / Requirement", str(a.mainGoal), true),
      ]),
    },
    {
      id: "additional",
      num: "13",
      title: "13. ADDITIONAL INFORMATION",
      fields: fieldsOf([
        field("Anything Else Shared", str(a.additionalInfo), true),
      ]),
    },
    {
      id: "declaration",
      num: "✓",
      title: "DECLARATION",
      fields: fieldsOf([
        hasVal(a.signature) || hasVal(a.declarationDate)
          ? field(
              "Confirmation",
              "I confirm that the information provided above is accurate to the best of my knowledge.",
              true,
            )
          : null,
        field("Signature", str(a.signature)),
        field("Date", str(a.declarationDate)),
      ]),
    },
  ];

  const cleanSections = rawSections.filter((sec) => sec.fields.length > 0);

  const kpis: { label: string; value: string }[] = [];
  if (hasVal(a.weightKg)) kpis.push({ label: "Weight", value: `${str(a.weightKg)} kg` });
  if (hasVal(a.heightCm)) kpis.push({ label: "Height", value: `${str(a.heightCm)} cm` });
  if (bmiNum !== null) kpis.push({ label: "BMI", value: `${bmiNum} · ${bmiLabel}` });
  if (hasVal(a.planRequired) || hasVal(a.recommendedPlan)) {
    kpis.push({
      label: "Selected Plan",
      value: str(a.planRequired) || str(a.recommendedPlan),
    });
  } else if (meta?.goalCalories) {
    kpis.push({ label: "Caloric Target", value: `${Math.round(meta.goalCalories)} kcal` });
  }

  return { sections: cleanSections, kpis, clientName, clientEmail };
}

export function printClientAssessmentPdf(
  data: Record<string, any>,
  meta?: { name?: string; email?: string; goalCalories?: number },
) {
  if (typeof document === "undefined" || !data) return;
  const { sections, kpis, clientName, clientEmail } = buildFilledAssessmentSections(
    data,
    meta,
  );
  const exportDate = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const sectionsHtml = sections
    .map(
      (sec) => `
      <section class="sec">
        <div class="sec-head">
          <span class="sec-num">${escHtml(sec.num)}</span>
          <span class="sec-title">${escHtml(sec.title)}</span>
        </div>
        <div class="grid">
          ${sec.fields
            .map(
              (f) => `
            <div class="card${f.wide ? " wide" : ""}">
              <div class="lbl">${escHtml(f.label)}</div>
              <div class="val">${escHtml(f.value)}</div>
            </div>`,
            )
            .join("")}
        </div>
      </section>`,
    )
    .join("");

  const kpisHtml = kpis.length
    ? `<div class="kpis" style="grid-template-columns: repeat(${Math.min(4, kpis.length)}, minmax(0, 1fr));">
        ${kpis
          .map(
            (k) => `
          <div class="kpi">
            <div class="kpi-lbl">${escHtml(k.label)}</div>
            <div class="kpi-val">${escHtml(k.value)}</div>
          </div>`,
          )
          .join("")}
      </div>`
    : "";

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>ChatHeal - ${escHtml(clientName)} Health Assessment</title>
<style>
  @page { size: A4; margin: 12mm 14mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body {
    margin: 0;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    color: #0f172a;
    background: #ffffff;
  }
  .hero {
    background: linear-gradient(135deg, #064e3b 0%, #0d7261 60%, #115e59 100%);
    color: #ffffff;
    border-radius: 14px;
    padding: 18px 22px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
    margin-bottom: 14px;
  }
  .brand { font-size: 20px; font-weight: 800; letter-spacing: -0.3px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
  .pill { background: rgba(255,255,255,0.18); border: 1px solid rgba(255,255,255,0.3); padding: 3px 10px; border-radius: 999px; font-size: 10px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; }
  .sub { font-size: 12px; color: rgba(255,255,255,0.88); margin-top: 5px; }
  .meta { text-align: right; font-size: 11px; color: rgba(255,255,255,0.9); line-height: 1.55; }
  .kpis { display: grid; gap: 8px; margin-bottom: 14px; }
  .kpi { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 9px 11px; }
  .kpi-lbl { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px; color: #047857; }
  .kpi-val { font-size: 13px; font-weight: 800; color: #064e3b; margin-top: 2px; word-break: break-word; }
  .sec { margin-bottom: 13px; break-inside: avoid-page; }
  .sec-head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-bottom: 5px;
    margin-bottom: 7px;
    border-bottom: 1.5px solid #d1fae5;
    break-after: avoid;
    page-break-after: avoid;
  }
  .sec-num {
    background: #133c2e;
    color: #ffffff;
    font-size: 9.5px;
    font-weight: 800;
    padding: 2px 8px;
    border-radius: 999px;
  }
  .sec-title {
    font-size: 11.5px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: #065f46;
  }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
  .card {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 7px 10px;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .card.wide { grid-column: 1 / -1; }
  .lbl { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; color: #64748b; }
  .val { font-size: 11.5px; font-weight: 600; color: #0f172a; margin-top: 2px; word-break: break-word; line-height: 1.4; }
  .footer {
    margin-top: 16px;
    padding-top: 9px;
    border-top: 1px solid #e2e8f0;
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    color: #64748b;
  }
</style>
</head>
<body>
  <div class="hero">
    <div>
      <div class="brand">ChatHeal <span class="pill">Health Assessment Report</span></div>
      <div class="sub">Health, Lifestyle &amp; Diet Intake Responses &mdash; <strong>${escHtml(clientName)}</strong></div>
    </div>
    <div class="meta">
      <div><strong>Generated:</strong> ${escHtml(exportDate)}</div>
      ${clientEmail ? `<div><strong>Email:</strong> ${escHtml(clientEmail)}</div>` : ""}
      ${hasVal(data.contactNumber) ? `<div><strong>Contact:</strong> ${escHtml(str(data.contactNumber))}</div>` : ""}
    </div>
  </div>
  ${kpisHtml}
  ${sectionsHtml || `<p style="font-size:12px;color:#64748b;">No assessment responses recorded yet.</p>`}
  <div class="footer">
    <span>ChatHeal Clinical Nutrition &bull; Dietitian Sujitha C.</span>
    <span>Contains only completed response fields</span>
  </div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 1500);
    }
  };

  setTimeout(triggerPrint, 250);
}
