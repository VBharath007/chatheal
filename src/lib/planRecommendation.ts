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
      rationale: `Recommended for your selected health goals and concerns (${conditions.map((c) => CONDITION_LABELS[c] || c).join(", ") || "overall health"}) with a ${dietLabel} meal plan.`,
      focusHighlights: ["Complete Care", `${dietLabel} Healthy Meals`, "Hormone & Gut Support"],
      source: "Chat Heal Plan Guide",
    };
  }
  if (
    (has(conditions, "fatty_liver", "diabetes", "cholesterol", "hypertension") && has(goals, "disease_reversal")) ||
    (hasTherapeuticCond && !hasWeight && !hasHormone)
  ) {
    return {
      recommendedPlan: "Therapeutic Nutrition Plan",
      rationale: `Focused ${dietLabel} meal plan made to support blood sugar, liver health, cholesterol, and blood pressure.`,
      focusHighlights: ["Heart & Sugar Care", "Liver-Friendly Foods", `${dietLabel} Home Meals`],
      source: "Chat Heal Plan Guide",
    };
  }
  if (has(conditions, "pcod", "thyroid") || (has(goals, "hormone_balance") && !hasWeight && !hasGut)) {
    return {
      recommendedPlan: "Hormone Balance Plan",
      rationale: `Targeted ${dietLabel} diet plan to help balance hormones, support regular periods, and improve thyroid energy.`,
      focusHighlights: ["Hormone & Cycle Support", "Balanced Blood Sugar", `${dietLabel} Nutrients`],
      source: "Chat Heal Plan Guide",
    };
  }
  if (hasWeight && hasGut && !hasTherapeuticCond && !has(conditions, "pcod", "thyroid")) {
    return {
      recommendedPlan: "Weight Loss + Gut Health Plan",
      rationale: `A balanced ${dietLabel} plan that relieves bloating and improves digestion while helping you lose weight steadily.`,
      focusHighlights: ["Light Digestion", "Healthy Weight Loss", `${dietLabel} Fiber & Protein`],
      source: "Chat Heal Plan Guide",
    };
  }
  if (hasGut && !hasWeight && !hasTherapeuticCond) {
    return {
      recommendedPlan: "Gut Health Plan",
      rationale: `Gentle ${dietLabel} meals designed to calm acidity, gas, and bloating while improving digestion.`,
      focusHighlights: ["Better Digestion", "Acidity & Bloat Relief", `${dietLabel} Gut-Friendly Meals`],
      source: "Chat Heal Plan Guide",
    };
  }
  if (hasWeight && !hasMuscle) {
    return {
      recommendedPlan: "Weight Loss Plan",
      rationale: `A practical, filling ${dietLabel} meal plan built for steady fat loss and inch loss without skipping meals.`,
      focusHighlights: ["Steady Weight Loss", "Filling High-Fiber Meals", `${dietLabel} Portion Control`],
      source: "Chat Heal Plan Guide",
    };
  }
  if (hasMuscle && !hasTherapeuticCond) {
    return {
      recommendedPlan: "Muscle Gain Plan",
      rationale: `Protein-rich ${dietLabel} nutrition to build strength, tone your body, and recover faster after workouts.`,
      focusHighlights: ["Rich Protein Meals", "Strength & Recovery", `${dietLabel} Fitness Fuel`],
      source: "Chat Heal Plan Guide",
    };
  }
  if (goals.length >= 2 || conditions.length >= 2) {
    return {
      recommendedPlan: "Complete Wellness Plan",
      rationale: `A complete ${dietLabel} daily meal plan designed around all the health goals and concerns you picked.`,
      focusHighlights: ["All-in-One Care", `${dietLabel} Daily Meals`, "Long-Term Health"],
      source: "Chat Heal Plan Guide",
    };
  }
  return {
    recommendedPlan: "Custom Diet & Nutrition Plan",
    rationale: `A personal ${dietLabel} meal plan matched to your health details and daily routine.`,
    focusHighlights: [`${dietLabel} Meal Plan`, "Balanced Nutrition"],
    source: "Chat Heal Plan Guide",
  };
}
