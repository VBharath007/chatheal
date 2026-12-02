export interface PlanRecommendation {
  recommendedPlan: string;
  rationale: string;
  focusHighlights: string[];
  source: string;
}

const CONDITION_LABELS: Record<string, string> = {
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
};

const DIET_LABELS: Record<string, string> = {
  veg: "Vegetarian",
  non_veg: "Non-Vegetarian",
  eggetarian: "Eggetarian",
  vegan: "Vegan",
  jain: "Jain / Sattvic",
};

function normTokens(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((x) => String(x || "").trim().toLowerCase()).filter(Boolean);
  }
  if (typeof val === "string") {
    return val.split(/[,;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);
  }
  return [];
}

export function computeLocalPlanRecommendation(data: Record<string, any> = {}): PlanRecommendation {
  const rawConds = normTokens(data.healthConditions);
  const condText = `${data.otherCondition || ""} ${data.otherHealthConcerns || ""}`.toLowerCase();
  const condSet = new Set(rawConds.filter((c) => c !== "general" && c !== "other"));
  if (condText.includes("pcod") || condText.includes("pcos")) condSet.add("pcod");
  if (condText.includes("thyroid")) condSet.add("thyroid");
  if (condText.includes("diabet") || condText.includes("sugar") || condText.includes("hba1c")) condSet.add("diabetes");
  if (condText.includes("cholesterol") || condText.includes("lipid") || condText.includes("heart")) condSet.add("cholesterol");
  if (condText.includes("liver")) condSet.add("fatty_liver");
  if (condText.includes("weight") || condText.includes("fat")) condSet.add("weight");
  if (condText.includes("gut") || condText.includes("bloat") || condText.includes("ibs") || condText.includes("acid") || condText.includes("constipat")) condSet.add("gut");
  if (condText.includes("fatigue") || condText.includes("energy")) condSet.add("fatigue");
  if (condText.includes("hair") || condText.includes("skin")) condSet.add("hair_skin");
  if (condText.includes("bp") || condText.includes("hypertension")) condSet.add("hypertension");

  const rawGoals = normTokens(data.wellnessGoals);
  const goalText = `${data.mainGoal || ""}`.toLowerCase();
  const goalSet = new Set(rawGoals);
  if (goalText.includes("fat") || goalText.includes("weight loss")) goalSet.add("fat_loss");
  if (goalText.includes("muscle") || goalText.includes("tone") || goalText.includes("strength")) goalSet.add("muscle_tone");
  if (goalText.includes("hormon") || goalText.includes("pcod") || goalText.includes("pcos")) goalSet.add("hormone_balance");
  if (goalText.includes("gut") || goalText.includes("bloat") || goalText.includes("digest")) goalSet.add("gut_reset");
  if (goalText.includes("revers") || goalText.includes("liver") || goalText.includes("diabet")) goalSet.add("disease_reversal");

  const conditions = [...condSet];
  const goals = [...goalSet];
  const dietRaw = String(data.dietType || "veg").trim();
  const dietLabel = DIET_LABELS[dietRaw.toLowerCase()] || dietRaw || "Balanced";

  const has = (list: string[], ...items: string[]) => items.some((x) => list.includes(x));
  const hasTherapeuticCond = has(conditions, "fatty_liver", "diabetes", "cholesterol", "hypertension");
  const hasHormone = has(conditions, "pcod", "thyroid") || has(goals, "hormone_balance");
  const hasGut = has(conditions, "gut") || has(goals, "gut_reset");
  const hasWeight = has(conditions, "weight") || has(goals, "fat_loss");
  const hasMuscle = has(goals, "muscle_tone");

  const distinctDomains = [
    hasTherapeuticCond || has(goals, "disease_reversal"),
    has(conditions, "pcod", "thyroid") || (has(goals, "hormone_balance") && !hasWeight && !hasGut),
    hasGut,
    hasWeight,
    hasMuscle,
  ].filter(Boolean).length;

  if (
    (conditions.length >= 2 && goals.length >= 2 && !(condSet.size === 2 && hasWeight && hasGut && !hasTherapeuticCond && !has(conditions, "pcod", "thyroid"))) ||
    distinctDomains >= 3
  ) {
    return {
      recommendedPlan: "Complete Wellness Plan",
      rationale: `Recommended for multi-condition & multi-goal care (${conditions.map((c) => CONDITION_LABELS[c] || c).join(", ") || "holistic health"}) with a ${dietLabel} protocol.`,
      focusHighlights: ["Multi-System Care", `${dietLabel} Anti-Inflammatory Meals`, "Hormone & Gut Synergy"],
      source: "Clinical Rule Matrix",
    };
  }
  if (
    (has(conditions, "fatty_liver", "diabetes", "cholesterol", "hypertension") && has(goals, "disease_reversal")) ||
    (hasTherapeuticCond && !hasWeight && !hasHormone)
  ) {
    return {
      recommendedPlan: "Therapeutic Nutrition Plan",
      rationale: `Clinically focused ${dietLabel} protocol designed for biomarker reversal and liver/metabolic marker stabilization.`,
      focusHighlights: ["Biomarker Reversal", "Low-Glycemic Hepatic Care", `${dietLabel} Whole Foods`],
      source: "Clinical Rule Matrix",
    };
  }
  if (has(conditions, "pcod", "thyroid") || (has(goals, "hormone_balance") && !hasWeight && !hasGut)) {
    return {
      recommendedPlan: "Hormone Balance Plan",
      rationale: `Targeted endocrine-supportive ${dietLabel} nutrition to regulate cycles, insulin sensitivity, and thyroid metabolism.`,
      focusHighlights: ["Endocrine & Cycle Support", "Insulin-Balancing Meals", `${dietLabel} Micronutrients`],
      source: "Clinical Rule Matrix",
    };
  }
  if (hasWeight && hasGut && !hasTherapeuticCond && !has(conditions, "pcod", "thyroid")) {
    return {
      recommendedPlan: "Weight Loss + Gut Health Plan",
      rationale: `Dual-action ${dietLabel} plan pairing gentle gut microbiome healing and bloat relief with sustainable fat loss.`,
      focusHighlights: ["De-Bloating Gut Protocol", "Sustainable Calorie Deficit", `${dietLabel} Fiber & Protein`],
      source: "Clinical Rule Matrix",
    };
  }
  if (hasGut && !hasWeight && !hasTherapeuticCond) {
    return {
      recommendedPlan: "Gut Health Plan",
      rationale: `Microbiome-restorative ${dietLabel} nutrition crafted to calm acidity, IBS, and bloating while boosting absorption.`,
      focusHighlights: ["Microbiome Restoration", "Bloat & Acidity Relief", `${dietLabel} Gut-Friendly Meals`],
      source: "Clinical Rule Matrix",
    };
  }
  if (hasWeight && !hasMuscle) {
    return {
      recommendedPlan: "Weight Loss Plan",
      rationale: `Structured calorie-calibrated ${dietLabel} fat-loss protocol built for stubborn fat and inch reduction without starvation.`,
      focusHighlights: ["Sustainable Fat Loss", "Satiety & High Fiber", `${dietLabel} Portion Calibration`],
      source: "Clinical Rule Matrix",
    };
  }
  if (hasMuscle && !hasTherapeuticCond) {
    return {
      recommendedPlan: "Muscle Gain Plan",
      rationale: `Protein-prioritized ${dietLabel} strength and lean toning nutrition supporting muscle recovery and metabolic rate.`,
      focusHighlights: ["High-Bioavailability Protein", "Lean Muscle Recovery", `${dietLabel} Strength Fuel`],
      source: "Clinical Rule Matrix",
    };
  }
  if (goals.length >= 2 || conditions.length >= 2) {
    return {
      recommendedPlan: "Complete Wellness Plan",
      rationale: `Integrated ${dietLabel} wellness chart addressing all selected health concerns and vitality goals together.`,
      focusHighlights: ["Holistic Wellness", `${dietLabel} Daily Nutrition`, "Root-Cause Balance"],
      source: "Clinical Rule Matrix",
    };
  }
  return {
    recommendedPlan: "Custom Diet & Nutrition Plan",
    rationale: `Tailored ${dietLabel} nutrition protocol aligned with your health profile and lifestyle goals.`,
    focusHighlights: [`${dietLabel} Meal Structure`, "Personalized Macro Balance"],
    source: "Clinical Rule Matrix",
  };
}
