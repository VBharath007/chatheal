export type AssessmentRecord = Record<string, any>;

const DIET_NORMALIZE_MAP: Record<string, string> = {
  veg: "Vegetarian",
  vegetarian: "Vegetarian",
  non_veg: "Non-Vegetarian",
  "non-veg": "Non-Vegetarian",
  nonveg: "Non-Vegetarian",
  "non-vegetarian": "Non-Vegetarian",
  eggetarian: "Eggetarian",
  egg: "Eggetarian",
  vegan: "Vegan",
  jain: "Other",
  other: "Other",
};

export function normalizeDietType(raw?: unknown): string {
  const val = String(raw ?? "").trim();
  if (!val) return "";
  return DIET_NORMALIZE_MAP[val.toLowerCase()] || val;
}

export function allowsNonVegDiet(dietType?: unknown): boolean {
  const norm = normalizeDietType(dietType);
  return norm === "Non-Vegetarian" || norm === "Eggetarian" || norm === "Other";
}

export function normalizeAssessmentInitialData(raw: AssessmentRecord = {}): AssessmentRecord {
  const next: AssessmentRecord = { ...raw };
  const rawDiet = String(next.dietType ?? "").trim();
  if (rawDiet) {
    const normalized = normalizeDietType(rawDiet);
    if (rawDiet.toLowerCase() === "jain" && !String(next.dietOtherDetails ?? "").trim()) {
      next.dietOtherDetails = "Jain / Sattvic";
    }
    next.dietType = normalized;
  }

  // Preserve historical records that filled sub-activities before exercise toggle was set
  if (
    !next.exercise &&
    (next.gym === "Yes" ||
      next.walking === "Yes" ||
      next.cardio === "Yes" ||
      next.yoga === "Yes" ||
      String(next.otherSports ?? "").trim().length > 0)
  ) {
    next.exercise = "Yes";
  }

  return next;
}

export const assessmentConditions = {
  fallAsleepDuration: (f: AssessmentRecord) => f.fallAsleepImmediately === "No",
  medicinesDetails: (f: AssessmentRecord) => f.takingMedicines === "Yes",
  surgeriesDetails: (f: AssessmentRecord) => f.surgeries === "Yes",
  painDetails: (f: AssessmentRecord) => f.jointOrBodyPain === "Yes",
  meditationFrequency: (f: AssessmentRecord) => f.meditation === "Yes",
  exerciseDetails: (f: AssessmentRecord) => f.exercise === "Yes",
  gymDays: (f: AssessmentRecord) => f.exercise === "Yes" && f.gym === "Yes",
  walkingDuration: (f: AssessmentRecord) => f.exercise === "Yes" && f.walking === "Yes",
  cardioType: (f: AssessmentRecord) => f.exercise === "Yes" && f.cardio === "Yes",
  yogaDays: (f: AssessmentRecord) => f.exercise === "Yes" && f.yoga === "Yes",
  allergiesDetails: (f: AssessmentRecord) => f.foodAllergies === "Yes",
  dietOtherDetails: (f: AssessmentRecord) => normalizeDietType(f.dietType) === "Other",
  veganDuration: (f: AssessmentRecord) => normalizeDietType(f.dietType) === "Vegan",
  plantProteinDetails: (f: AssessmentRecord) => f.consumePlantProtein === "Yes",
  nonVegSection: (f: AssessmentRecord) => allowsNonVegDiet(f.dietType),
  nonVegOtherDetails: (f: AssessmentRecord) =>
    allowsNonVegDiet(f.dietType) &&
    Array.isArray(f.nonVegFoods) &&
    f.nonVegFoods.includes("Other"),
  avoidNonVegDays: (f: AssessmentRecord) =>
    allowsNonVegDiet(f.dietType) && f.avoidNonVegSpecificDays === "Yes",
  teaCups: (f: AssessmentRecord) => f.drinkTea === "Yes",
  coffeeCups: (f: AssessmentRecord) => f.drinkCoffee === "Yes",
  sugarAmount: (f: AssessmentRecord) => f.addSugar === "Yes",
  snackTime: (f: AssessmentRecord) => f.snacksBetweenMeals === "Yes",
  difficultyTimingDetails: (f: AssessmentRecord) => f.difficultyFixedTiming === "Yes",
};

interface ConditionalRule {
  when: (f: AssessmentRecord) => boolean;
  clear: Record<string, string | string[]>;
}

const CONDITIONAL_RULES: ConditionalRule[] = [
  { when: assessmentConditions.fallAsleepDuration, clear: { fallAsleepDuration: "" } },
  { when: assessmentConditions.medicinesDetails, clear: { medicinesDetails: "" } },
  { when: assessmentConditions.surgeriesDetails, clear: { surgeriesDetails: "" } },
  { when: assessmentConditions.painDetails, clear: { painDetails: "" } },
  { when: assessmentConditions.meditationFrequency, clear: { meditationFrequency: "" } },
  {
    when: assessmentConditions.exerciseDetails,
    clear: {
      gym: "",
      gymDays: "",
      walking: "",
      walkingDuration: "",
      cardio: "",
      cardioType: "",
      yoga: "",
      yogaDays: "",
      otherSports: "",
    },
  },
  { when: assessmentConditions.gymDays, clear: { gymDays: "" } },
  { when: assessmentConditions.walkingDuration, clear: { walkingDuration: "" } },
  { when: assessmentConditions.cardioType, clear: { cardioType: "" } },
  { when: assessmentConditions.yogaDays, clear: { yogaDays: "" } },
  { when: assessmentConditions.allergiesDetails, clear: { allergiesDetails: "" } },
  { when: assessmentConditions.dietOtherDetails, clear: { dietOtherDetails: "" } },
  { when: assessmentConditions.veganDuration, clear: { veganDuration: "" } },
  { when: assessmentConditions.plantProteinDetails, clear: { plantProteinDetails: "" } },
  {
    when: assessmentConditions.nonVegSection,
    clear: {
      nonVegFoods: [],
      nonVegOtherDetails: "",
      avoidNonVegSpecificDays: "",
      avoidNonVegDays: [],
    },
  },
  { when: assessmentConditions.nonVegOtherDetails, clear: { nonVegOtherDetails: "" } },
  { when: assessmentConditions.avoidNonVegDays, clear: { avoidNonVegDays: [] } },
  { when: assessmentConditions.teaCups, clear: { teaCups: "" } },
  { when: assessmentConditions.coffeeCups, clear: { coffeeCups: "" } },
  { when: assessmentConditions.sugarAmount, clear: { sugarAmount: "" } },
  { when: assessmentConditions.snackTime, clear: { snackTime: "" } },
  {
    when: assessmentConditions.difficultyTimingDetails,
    clear: { difficultyTimingDetails: "" },
  },
];

export function sanitizeAssessmentConditionals(raw: AssessmentRecord = {}): AssessmentRecord {
  const next = normalizeAssessmentInitialData(raw);
  for (const rule of CONDITIONAL_RULES) {
    if (!rule.when(next)) {
      for (const [k, emptyVal] of Object.entries(rule.clear)) {
        next[k] = Array.isArray(emptyVal) ? [] : emptyVal;
      }
    }
  }
  return next;
}
