"use client";
import { apiBase } from "@/lib/api";
import { convertToGrams } from "@/modules/nutrition/unitConverter";
export type Item = {
  id: string;
  day: number;
  meal: string;
  food: string;
  planned: string;
  source: string;
};
export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const units = [
  "g",
  "ml",
  "piece",
  "cup",
  "tbsp",
  "tsp",
  "serving",
  "liter",
];
export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
export function monday() {
  const d = new Date(today() + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

const DIET_KEY = "chatheal-diet-demo-v3";

function estimateMacros(food: string, quantity?: number | null, unit = "g") {
  const s = (food || "").toLowerCase();
  const per100 = (() => {
    // Authentic INDB per-100g reference values for offline/demo fallback
    if (s.includes("pumpkin") || s.includes("pumkin") || s.includes("ash gourd")) return { calories: 17.45, protein: 0.79, fat: 0.14, carbs: 2.84, fiber: 3.37 }; // NIN D001
    if (s.includes("fenugreek") || s.includes("cumin")) return { calories: 356, protein: 17.8, fat: 22.3, carbs: 44.2, fiber: 10.5 };
    if (s.includes("chia")) return { calories: 486, protein: 16.5, fat: 30.7, carbs: 42.1, fiber: 34.4 }; // US H506
    if (s.includes("egg")) return { calories: 134.7, protein: 13.1, fat: 9.0, carbs: 0.0, fiber: 0.0 }; // NIN M001
    if (s.includes("curd")) return { calories: 60.0, protein: 3.1, fat: 4.0, carbs: 3.0, fiber: 0.0 };
    if (s.includes("apple")) return { calories: 62.4, protein: 0.3, fat: 0.6, carbs: 13.1, fiber: 2.6 };
    if (s.includes("guava")) return { calories: 32.3, protein: 1.4, fat: 0.3, carbs: 5.1, fiber: 8.6 };
    if (s.includes("sweet potato")) return { calories: 108.9, protein: 1.3, fat: 0.3, carbs: 24.3, fiber: 4.0 };
    if (s.includes("chicken")) return { calories: 168.3, protein: 21.8, fat: 9.0, carbs: 0.0, fiber: 0.0 };
    if (s.includes("fish")) return { calories: 123.0, protein: 19.1, fat: 5.1, carbs: 0.0, fiber: 0.0 };
    if (s.includes("mutton")) return { calories: 118.0, protein: 21.5, fat: 3.6, carbs: 0.0, fiber: 0.0 };
    if (s.includes("soya")) return { calories: 381.0, protein: 37.8, fat: 19.4, carbs: 12.8, fiber: 22.6 };
    if (s.includes("payaru") || s.includes("moong")) return { calories: 293.7, protein: 22.5, fat: 1.1, carbs: 46.1, fiber: 17.0 };
    if (s.includes("dosai") || s.includes("dosa")) return { calories: 168.0, protein: 4.5, fat: 3.7, carbs: 28.0, fiber: 2.0 };
    if (s.includes("idli") || s.includes("idly")) return { calories: 146.0, protein: 4.5, fat: 1.0, carbs: 28.0, fiber: 1.2 };
    if (s.includes("millet") || s.includes("rice")) return { calories: 331.0, protein: 12.3, fat: 4.3, carbs: 60.9, fiber: 8.0 };
    return null;
  })();

  if (!per100) return { calories: null, protein: null, fat: null, carbs: null, fiber: null };
  let grams = 100;
  if (quantity != null && quantity > 0) {
    const conv = convertToGrams(quantity, unit || "g", { foodName: food });
    grams = conv.valid && conv.grams != null ? conv.grams : quantity;
  }
  const factor = grams / 100;
  const r2 = (v: number) => Math.round(v * factor * 100) / 100;
  return {
    calories: r2(per100.calories),
    protein: r2(per100.protein),
    fat: r2(per100.fat),
    carbs: r2(per100.carbs),
    fiber: r2(per100.fiber),
  };
}

function seedDietDb() {
  const wk = monday();
  const planId = "plan-gut-1";
  const lunchProteins = [
    "100gm chicken",
    "100gm fish",
    "100gm mutton liver",
    "100gm soyachunks",
    "100gm chicken",
    "100gm soya chuks",
    "100gm fish",
  ];
  const dinners = [
    "pacha payaru dosai 1+ cucumber, carrot, tomato, onion salad",
    "black channa 100gm salad(onion, cucumber, tomato, yellow capsicum) with paneer25gm dressing",
    "mixed payaru adai +peanut chutney without oil",
    "white channa cutlet 100gm with paneer",
    "any payaru dosai 1+ cucumber, carrot, tomato, onion salad",
    "rajma salad(onion, cucumber, tomato, red capsicum) 100gm",
    "karuppu ulunthu adai with any chutny and salad",
  ];
  const items: Item[] = days.flatMap((_, dIdx) => [
    {
      id: `i-${dIdx}-1`,
      day: dIdx,
      meal: "Empty Stomach",
      food: "White Pumkin Juice",
      planned: "1 glass (250 ml)",
      source: "Coach Plan",
    },
    {
      id: `i-${dIdx}-2`,
      day: dIdx,
      meal: "Early Morning",
      food: "cumin 1tbs + fenugreek 1tbs (half liter)",
      planned: "500 ml",
      source: "Coach Plan",
    },
    {
      id: `i-${dIdx}-3`,
      day: dIdx,
      meal: "Morning or lunch",
      food: "2 table spoon seeds powder",
      planned: "2 tbsp",
      source: "Coach Plan",
    },
    {
      id: `i-${dIdx}-4`,
      day: dIdx,
      meal: "Breakfast",
      food: "2 whole egg boiled + curd 150 g, 1tbs(14 g) chia seeds(soak half an hour), apple 100 gm+ any payaru 50 gm boiled+Sweet potato boiled 50gm+shopped carror and cucumber 50 to 100 gm",
      planned: "1 complete plate",
      source: "Coach Plan",
    },
    {
      id: `i-${dIdx}-5`,
      day: dIdx,
      meal: "Lunch",
      food: `${lunchProteins[dIdx]}+ guava 150g+ poriyal+ keerai poriyal+ then take any kind of rice like sambar, rasam any thing with any one millet rice`,
      planned: "1 balanced meal",
      source: "Coach Plan",
    },
    {
      id: `i-${dIdx}-6`,
      day: dIdx,
      meal: "Dinner",
      food: dinners[dIdx],
      planned: "1 serving",
      source: "Coach Plan",
    },
    {
      id: `i-${dIdx}-7`,
      day: dIdx,
      meal: "Water",
      food: "3 liters (1tsp cumin, 1tsp malli, 1tsp fennel(sombu)) , (1 liter amla water)",
      planned: "4 liters total",
      source: "Coach Plan",
    },
  ]);

  return {
    categories: [
      { id: "cat-gut", name: "Gut Health & Hormone Balance", member_count: 1 },
      { id: "cat-weight", name: "Metabolic Weight Loss", member_count: 1 },
    ],
    members: [
      {
        id: "client",
        name: "Bharath",
        email: "client@chatheal.local",
        category_id: "cat-gut",
        category_name: "Gut Health & Hormone Balance",
      },
      {
        id: "client2",
        name: "Priya Sharma",
        email: "priya@chatheal.local",
        category_id: "cat-weight",
        category_name: "Metabolic Weight Loss",
      },
    ],
    plans: [
      {
        id: planId,
        category_id: "cat-gut",
        category_name: "Gut Health & Hormone Balance",
        week_start: wk,
        title: "Weekly Gut & Hormone Reset Plan",
        published: 1,
        item_count: items.length,
        items,
      },
    ],
    reports: [
      {
        id: "rep-1",
        date: today(),
        user_id: "client",
        user_name: "Bharath",
        category_name: "Gut Health & Hormone Balance",
        status: "draft",
        submitted_at: null,
        entries: [],
        extras: [],
      },
    ],
    careProfile: {
      version: 1,
      joined: wk,
      private_notes: "",
      targets: {
        calories: 2000,
        calories_min: 1700,
        protein: 95,
        fat: 60,
        carbs: 220,
        fiber: 30,
        water: 3,
      },
      fields: [{ id: "energy", label: "Afternoon energy (1-10)" }],
      tests: [
        {
          id: "t1",
          category: "Metabolic Panel",
          tests: "HbA1c, Fasting Insulin, Lipid Profile",
          done: true,
        },
        {
          id: "t2",
          category: "Thyroid & Micronutrients",
          tests: "TSH, Vitamin D3, Vitamin B12",
          done: false,
        },
      ],
    },
    careChart: {
      version: 1,
      rows: items
        .filter((i) => i.day === (new Date(today() + "T00:00:00Z").getUTCDay() + 6) % 7)
        .map((i) => ({
          id: i.id,
          food: i.food,
          portion: i.planned || i.meal,
          servings: 1,
          ...estimateMacros(i.food),
        })),
      targets: {
        calories: 2000,
        calories_min: 1700,
        protein: 95,
        fat: 60,
        carbs: 220,
        fiber: 30,
        water: 3,
      },
      note: "Prioritize 30g protein at breakfast and 3L hydration.",
      published: true,
    },
    careWellness: {
      version: 1,
      water: 2.25,
      sleep: "22:30",
      wake: "06:30",
      awakenings: 0,
      fitness: "30m Brisk Walk + Mobility",
      minutes: 30,
      custom: { energy: "8" },
    },
    careFiles: [
      {
        id: "f1",
        name: "Week-1-Gut-Protocol.pdf",
        kind: "diet_plan",
        shared: true,
        week: 1,
        title: "Week 1 Gut & Hormone Protocol",
        created_at: new Date().toISOString(),
      },
    ],
  };
}

function getDietDb() {
  if (typeof window === "undefined") return seedDietDb();
  try {
    const raw = localStorage.getItem(DIET_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const fresh = seedDietDb();
  try {
    localStorage.setItem(DIET_KEY, JSON.stringify(fresh));
  } catch {}
  return fresh;
}

function saveDietDb(db: any) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DIET_KEY, JSON.stringify(db));
  } catch {}
}

function localDietRequest(path: string, method = "GET", body?: any): any {
  const db = getDietDb();
  const url = new URL(path, "http://demo");
  const p = url.pathname;
  const qDate = url.searchParams.get("date") || today();

  if (p === "/categories") {
    if (method === "POST") {
      const cat = {
        id: "cat-" + Date.now(),
        name: String(body?.name || "New Category"),
        member_count: 0,
      };
      db.categories.push(cat);
      saveDietDb(db);
      return cat;
    }
    return db.categories;
  }

  if (p === "/members") return db.members;

  if (p.startsWith("/members/") && method === "PUT") {
    const id = p.split("/")[2];
    const m = db.members.find((x: any) => x.id === id);
    if (m) {
      m.category_id = body?.category_id || "";
      const cat = db.categories.find((c: any) => c.id === m.category_id);
      m.category_name = cat?.name || "";
      saveDietDb(db);
    }
    return { ok: true };
  }

  if (p === "/plans") {
    if (method === "POST") {
      const cat = db.categories.find((c: any) => c.id === body?.category_id);
      const plan = {
        id: "plan-" + Date.now(),
        category_id: body?.category_id || db.categories[0]?.id || "cat-gut",
        category_name: cat?.name || "Gut Health & Hormone Balance",
        week_start: body?.week_start || monday(),
        title: body?.title || "Weekly nourishment plan",
        published: 0,
        items: Array.isArray(body?.items) ? body.items : [],
        item_count: Array.isArray(body?.items) ? body.items.length : 0,
      };
      db.plans.unshift(plan);
      saveDietDb(db);
      return plan;
    }
    return db.plans;
  }

  if (p.endsWith("/publish") && method === "POST") {
    const id = p.split("/")[2];
    const plan = db.plans.find((x: any) => x.id === id);
    if (plan) plan.published = 1;
    saveDietDb(db);
    return { ok: true };
  }

  if (p === "/reports") return db.reports;

  if (p === "/today") {
    const plan = db.plans.find((pl: any) => pl.published) || db.plans[0] || null;
    const dayIdx = (new Date(qDate + "T00:00:00Z").getUTCDay() + 6) % 7;
    const dayItems = plan
      ? (plan.items || []).filter((i: any) => Number(i.day) === dayIdx)
      : [];
    const rep = db.reports.find((r: any) => r.date === qDate) || null;
    const unlockedRep =
      rep && rep.id === "rep-1" && (rep.entries || []).length <= 1
        ? { ...rep, status: "draft", submitted_at: null }
        : rep;
    return {
      date: qDate,
      plan: plan ? { ...plan, items: dayItems } : null,
      items: dayItems,
      report: unlockedRep,
    };
  }

  if (p === "/report" && method === "PUT") {
    let rep = db.reports.find((r: any) => r.date === (body?.date || qDate));
    if (!rep) {
      rep = {
        id: "rep-" + Date.now(),
        date: body?.date || qDate,
        user_id: "client",
        user_name: "Bharath",
        category_name: "Gut Health & Hormone Balance",
        status: body?.submit ? "submitted" : "draft",
        entries: [],
        extras: [],
      };
      db.reports.push(rep);
    }
    rep.entries = body?.entries || [];
    rep.extras = body?.extras || [];
    rep.status = body?.submit ? "submitted" : "draft";
    if (body?.submit) rep.submitted_at = new Date().toISOString();
    saveDietDb(db);
    return { ok: true, report: rep };
  }

  if (p === "/report/photo" && method === "PUT") {
    const rep = db.reports.find((r: any) => r.date === (body?.date || qDate));
    if (!rep) return { ok: false };
    if (body?.entry_id) {
      rep.entries = (rep.entries || []).map((e: any) =>
        e.id === body.entry_id ? { ...e, image: body.image || undefined } : e,
      );
    } else if (body?.extra_index !== undefined && rep.extras?.[body.extra_index]) {
      rep.extras[body.extra_index] = {
        ...rep.extras[body.extra_index],
        image: body.image || undefined,
      };
    }
    saveDietDb(db);
    return { ok: true, image: body?.image || null };
  }

  if (p === "/analytics") {
    const plan = db.plans.find((pl: any) => pl.published) || db.plans[0] || null;
    const calcDay = (dStr: string) => {
      const dayIdx = (new Date(dStr + "T00:00:00Z").getUTCDay() + 6) % 7;
      const dayItems: any[] = plan
        ? (plan.items || []).filter((i: any) => Number(i.day) === dayIdx)
        : [];
      const rep = (db.reports || []).find((r: any) => r.date === dStr);
      let calories = 0;
      let protein = 0;
      let carbs = 0;
      let fat = 0;
      let fiber = 0;
      if (rep) {
        for (const e of rep.entries || []) {
          if (e.status === "skipped") continue;
          const planned = dayItems.find((i: any) => i.id === e.id || i.id === e.item_id);
          const est = estimateMacros(e.replacement_food || planned?.food || e.food || "");
          calories += Number(e.calories ?? est.calories) || 0;
          protein += Number(e.protein ?? est.protein) || 0;
          carbs += Number(e.carbs ?? est.carbs) || 0;
          fat += Number(e.fat ?? est.fat) || 0;
          fiber += Number(e.fiber ?? est.fiber) || 0;
        }
        for (const ex of rep.extras || []) {
          if (!ex.food) continue;
          const est = estimateMacros(ex.food, ex.quantity, ex.unit);
          calories += Number(ex.calories ?? est.calories) || 0;
          protein += Number(ex.protein ?? est.protein) || 0;
          carbs += Number(ex.carbs ?? est.carbs) || 0;
          fat += Number(ex.fat ?? est.fat) || 0;
          fiber += Number(ex.fiber ?? est.fiber) || 0;
        }
      }
      return {
        date: dStr,
        calories: Math.round(calories),
        protein: Math.round(protein),
        carbs: Math.round(carbs),
        fat: Math.round(fat),
        fiber: Math.round(fiber),
        hasReport: !!(rep && ((rep.entries && rep.entries.length) || (rep.extras && rep.extras.length))),
        submitted: !!rep?.submitted_at,
      };
    };
    const days7 = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(qDate + "T00:00:00Z");
      d.setUTCDate(d.getUTCDate() - 6 + i);
      return calcDay(d.toISOString().slice(0, 10));
    });
    const todayData = days7[6];
    const totals = days7.reduce(
      (acc, d) => ({
        calories: acc.calories + d.calories,
        protein: acc.protein + d.protein,
        carbs: acc.carbs + d.carbs,
        fat: acc.fat + d.fat,
        fiber: acc.fiber + d.fiber,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 },
    );
    const activeDays = days7.filter((d) => d.calories > 0).length;
    const div = Math.max(activeDays, 1);
    return {
      date: qDate,
      today: todayData,
      week: {
        days: days7,
        totals,
        averages: {
          calories: Math.round(totals.calories / div),
          protein: Math.round(totals.protein / div),
          carbs: Math.round(totals.carbs / div),
          fat: Math.round(totals.fat / div),
          fiber: Math.round(totals.fiber / div),
        },
        activeDays,
      },
    };
  }

  if (p === "/care/workspace") {
    const plan = db.plans.find((pl: any) => pl.published) || db.plans[0] || null;
    const dayIdx = (new Date(qDate + "T00:00:00Z").getUTCDay() + 6) % 7;
    const dayItems: any[] = plan
      ? (plan.items || []).filter((i: any) => Number(i.day) === dayIdx)
      : [];

    const planTotals = dayItems.reduce(
      (acc, item) => {
        const m = estimateMacros(item.food);
        return {
          calories: acc.calories + m.calories,
          protein: acc.protein + m.protein,
          fat: acc.fat + m.fat,
          carbs: acc.carbs + m.carbs,
          fiber: acc.fiber + m.fiber,
        };
      },
      { calories: 0, protein: 0, fat: 0, carbs: 0, fiber: 0 },
    );

    const rep = db.reports.find((r: any) => r.date === qDate) || null;
    const eatenRows: any[] = [];

    if (rep) {
      for (const e of rep.entries || []) {
        if (e.status === "skipped") continue;
        const planned = dayItems.find((i: any) => i.id === e.id || i.id === e.item_id);
        const foodName = e.replacement_food || planned?.food || e.food || "Meal";
        const est = estimateMacros(foodName, e.quantity, e.unit);
        eatenRows.push({
          id: e.id || e.item_id || "e-" + eatenRows.length,
          food: foodName,
          portion: e.quantity
            ? `${e.quantity} ${e.unit || "g"}`
            : planned?.planned || planned?.meal || "1 serving",
          servings: 1,
          calories: e.calories ?? est.calories,
          protein: e.protein ?? est.protein,
          fat: e.fat ?? est.fat,
          carbs: e.carbs ?? est.carbs,
          fiber: e.fiber ?? est.fiber,
        });
      }
      for (let idx = 0; idx < (rep.extras || []).length; idx++) {
        const ex = rep.extras[idx];
        if (!ex.food) continue;
        const est = estimateMacros(ex.food, ex.quantity, ex.unit);
        eatenRows.push({
          id: "ex-" + idx,
          food: ex.food,
          portion: ex.quantity ? `${ex.quantity} ${ex.unit || "g"}` : "Extra",
          servings: 1,
          calories: ex.calories ?? est.calories,
          protein: ex.protein ?? est.protein,
          fat: ex.fat ?? est.fat,
          carbs: ex.carbs ?? est.carbs,
          fiber: ex.fiber ?? est.fiber,
        });
      }
    }

    const dynamicTargets = dayItems.length
      ? {
          ...db.careChart?.targets,
          calories: planTotals.calories,
          calories_min: null,
          protein: planTotals.protein,
          fat: planTotals.fat,
          carbs: planTotals.carbs,
          fiber: planTotals.fiber,
        }
      : db.careChart?.targets;

    return {
      profile: {
        ...db.careProfile,
        targets: dynamicTargets,
      },
      chart: {
        ...db.careChart,
        targets: dynamicTargets,
        rows: eatenRows,
      },
      wellness: db.careWellness,
      files: db.careFiles,
      history: [{ date: qDate, published: true }],
      plans: db.plans.map((pl: any) => ({
        id: pl.id,
        title: pl.title,
        week: pl.week_start,
      })),
      week_number: 1,
    };
  }

  if (p === "/care/report-rows") {
    const plan = db.plans.find((pl: any) => pl.published) || db.plans[0] || null;
    const dayIdx = (new Date(qDate + "T00:00:00Z").getUTCDay() + 6) % 7;
    const dayItems: any[] = plan
      ? (plan.items || []).filter((i: any) => Number(i.day) === dayIdx)
      : [];
    const rep = db.reports.find((r: any) => r.date === qDate) || null;
    const rows: any[] = [];
    if (rep) {
      for (const e of rep.entries || []) {
        if (e.status === "skipped") continue;
        const planned = dayItems.find((i: any) => i.id === e.id || i.id === e.item_id);
        rows.push({
          id: e.id || e.item_id || "e-" + rows.length,
          food: e.replacement_food || planned?.food || e.food || "Meal",
          portion: e.quantity
            ? `${e.quantity} ${e.unit || "g"}`
            : planned?.planned || planned?.meal || "1 serving",
          servings: 1,
          calories: e.calories ?? null,
          protein: e.protein ?? null,
          fat: e.fat ?? null,
          carbs: e.carbs ?? null,
          fiber: e.fiber ?? null,
        });
      }
      for (let idx = 0; idx < (rep.extras || []).length; idx++) {
        const ex = rep.extras[idx];
        if (!ex.food) continue;
        rows.push({
          id: "ex-" + idx,
          food: ex.food,
          portion: ex.quantity ? `${ex.quantity} ${ex.unit || "g"}` : "Extra",
          servings: 1,
          calories: ex.calories ?? null,
          protein: ex.protein ?? null,
          fat: ex.fat ?? null,
          carbs: ex.carbs ?? null,
          fiber: ex.fiber ?? null,
        });
      }
    }
    return { rows };
  }

  if (p === "/care/wellness" && method === "PUT") {
    db.careWellness = { ...db.careWellness, ...body };
    saveDietDb(db);
    return db.careWellness;
  }

  if (p === "/care/chart" && method === "PUT") {
    db.careChart = {
      ...db.careChart,
      ...body,
      published: body?.publish ?? db.careChart.published,
    };
    saveDietDb(db);
    return db.careChart;
  }

  if (p === "/care/profile" && method === "PUT") {
    db.careProfile = { ...db.careProfile, ...body };
    saveDietDb(db);
    return db.careProfile;
  }

  if (p === "/care/files" && method === "POST") {
    const file = {
      id: "f-" + Date.now(),
      name: body?.name || "Clinical-File.pdf",
      kind: body?.kind || "diet_plan",
      shared: !!body?.shared,
      week: body?.week || 1,
      title: body?.title || body?.name || "Clinical Document",
      created_at: new Date().toISOString(),
    };
    db.careFiles.unshift(file);
    saveDietDb(db);
    return file;
  }

  return {};
}

export async function request(
  path: string,
  method = "GET",
  body?: unknown,
) {
  try {
    const r = await fetch(
      apiBase() +
        "/diet" +
        path,
      {
        method,
        signal: AbortSignal.timeout(25000),
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Portal": "client" },
        body: body ? JSON.stringify(body) : undefined,
      },
    );
    if (r.status === 401) {
      return localDietRequest(path, method, body);
    }
    if (!r.ok) {
      const e = await r.json().catch(() => ({}));
      throw new Error(e.error || "Request failed. Please try again.");
    }
    return r.json();
  } catch (err) {
    const msg = (err as Error)?.message || "";
    if (
      /failed to fetch|network|abort|timeout|load failed/i.test(msg) ||
      !(err instanceof Error && msg && !/failed to fetch/i.test(msg))
    ) {
      return localDietRequest(path, method, body);
    }
    throw err;
  }
}

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c ^= bytes[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function xmlEsc(v: unknown): string {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function colRef(c: number): string {
  let s = "";
  let n = c + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

function buildXlsxBlob(rows: (string | number)[][]): Blob {
  const enc = new TextEncoder();
  const sheetRows = rows
    .map((row, rIdx) => {
      const cells = row
        .map((val, cIdx) => {
          const ref = colRef(cIdx) + (rIdx + 1);
          if (typeof val === "number" && Number.isFinite(val)) {
            return `<c r="${ref}"><v>${val}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t>${xmlEsc(val)}</t></is></c>`;
        })
        .join("");
      return `<row r="${rIdx + 1}">${cells}</row>`;
    })
    .join("");

  const files: [string, Uint8Array][] = [
    [
      "[Content_Types].xml",
      enc.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      ),
    ],
    [
      "_rels/.rels",
      enc.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      ),
    ],
    [
      "xl/workbook.xml",
      enc.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Report" sheetId="1" r:id="rId1"/></sheets></workbook>',
      ),
    ],
    [
      "xl/_rels/workbook.xml.rels",
      enc.encode(
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      ),
    ],
    [
      "xl/worksheets/sheet1.xml",
      enc.encode(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${sheetRows}</sheetData></worksheet>`,
      ),
    ],
  ];

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const [name, data] of files) {
    const nameBytes = enc.encode(name);
    const crc = crc32(data);
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    localParts.push(local, data);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, 0, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralParts.push(central);

    offset += local.length + data.length;
  }

  const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  return new Blob(
    [...(localParts as BlobPart[]), ...(centralParts as BlobPart[]), eocd as BlobPart],
    {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  );
}

export type ReportDownloadContext = {
  clientName?: string | null;
  categoryName?: string | null;
  planTitle?: string | null;
  date?: string | null;
  items?: Item[];
  entries?: Array<Record<string, any>>;
  extras?: Array<Record<string, any>>;
  demo?: boolean;
};

function buildStandaloneXlsx(path: string, ctx?: ReportDownloadContext): Blob {
  const db = getDietDb();
  const url = new URL(path, "http://demo");
  const qDate = ctx?.date || url.searchParams.get("date") || today();
  const plan = db.plans.find((pl: any) => pl.published) || db.plans[0] || null;
  const dayIdx = (new Date(qDate + "T00:00:00Z").getUTCDay() + 6) % 7;
  const dayItems: any[] = Array.isArray(ctx?.items)
    ? ctx.items
    : plan
      ? (plan.items || []).filter((i: any) => Number(i.day) === dayIdx)
      : [];

  const rows: (string | number)[][] = [
    [
      "Client",
      "Date",
      "Category",
      "Meal",
      "Food",
      "Planned / Portion",
      "Status",
      "Calories (kcal)",
      "Protein (g)",
      "Fat (g)",
      "Carbs (g)",
      "Fibre (g)",
    ],
  ];

  const rep = (db.reports || []).find((r: any) => r.date === qDate);
  const clientName =
    String(
      ctx?.clientName ||
        (ctx?.demo || !ctx ? rep?.name || rep?.user_name : "") ||
        "Client",
    ).trim() || "Client";
  const catName =
    ctx?.categoryName ||
    rep?.category_name ||
    plan?.category_name ||
    "Personalized Diet Plan";

  const activeEntries = Array.isArray(ctx?.entries)
    ? ctx.entries
    : rep?.entries || [];
  const activeExtras = Array.isArray(ctx?.extras)
    ? ctx.extras
    : rep?.extras || [];

  for (const item of dayItems) {
    const entry = activeEntries.find(
      (e: any) => e.id === item.id || e.item_id === item.id,
    );
    const sideFoods: string[] = Array.isArray(entry?.side_foods)
      ? entry.side_foods
          .filter((sf: any) => sf && String(sf.food || "").trim())
          .map((sf: any) =>
            sf.quantity != null && Number(sf.quantity) > 0
              ? `${sf.quantity} ${sf.unit || "g"} ${sf.food}`.trim()
              : String(sf.food).trim(),
          )
      : [];
    const baseFood =
      entry?.status === "changed" && entry?.replacement_food
        ? String(entry.replacement_food).trim()
        : item.food;
    const foodName =
      sideFoods.length > 0 ? [baseFood, ...sideFoods].filter(Boolean).join(" + ") : baseFood;
    const est = ctx?.items
      ? { calories: null, protein: null, fat: null, carbs: null, fiber: null }
      : estimateMacros(foodName, entry?.quantity, entry?.unit || "g");
    const portionText =
      entry?.status === "skipped"
        ? "Not eaten"
        : entry?.quantity != null && Number(entry.quantity) > 0
          ? `${entry.quantity} ${entry.unit || "g"}`
          : item.planned || "";
    rows.push([
      clientName,
      qDate,
      catName,
      item.meal,
      foodName,
      portionText,
      entry?.status || "planned",
      entry?.calories ?? est.calories ?? "",
      entry?.protein ?? est.protein ?? "",
      entry?.fat ?? est.fat ?? "",
      entry?.carbs ?? est.carbs ?? "",
      entry?.fiber ?? est.fiber ?? "",
    ]);
  }

  for (const ex of activeExtras) {
    if (!ex?.food) continue;
    const est = ctx?.items
      ? { calories: null, protein: null, fat: null, carbs: null, fiber: null }
      : estimateMacros(ex.food, ex.quantity, ex.unit || "g");
    rows.push([
      clientName,
      qDate,
      catName,
      "Extra / Hotel Food",
      ex.food,
      ex.quantity ? `${ex.quantity} ${ex.unit || "g"}` : "Extra",
      "extra",
      ex.calories ?? est.calories ?? "",
      ex.protein ?? est.protein ?? "",
      ex.fat ?? est.fat ?? "",
      ex.carbs ?? est.carbs ?? "",
      ex.fiber ?? est.fiber ?? "",
    ]);
  }

  return buildXlsxBlob(rows);
}

function parseDownloadFilename(header: string | null, fallbackName: string): string {
  if (!header) return fallbackName;
  const star = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^["']|["']$/g, ""));
    } catch {}
  }
  const plain = header.match(/filename="?([^";]+)"?/i);
  if (plain?.[1]) return plain[1].trim();
  return fallbackName;
}

export async function download(
  path: string,
  name: string,
  ctx?: ReportDownloadContext,
) {
  try {
    const r = await fetch(
      apiBase() +
        "/diet" +
        path,
      {
        signal: AbortSignal.timeout(25000),
        credentials: "include",
        headers: { "X-Portal": "client" },
      },
    );
    if (!r.ok) {
      const errBody = await r.json().catch(() => ({}));
      throw new Error(errBody?.error || "Download failed");
    }
    const serverName = parseDownloadFilename(r.headers.get("content-disposition"), name);
    const url = URL.createObjectURL(await r.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = serverName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch (err) {
    const isDemoSession =
      !!ctx?.demo ||
      (typeof window !== "undefined" &&
        sessionStorage.getItem("chatheal-client-mode") === "demo");
    const canFallbackToLocalSheet =
      isDemoSession || (path.startsWith("/my-report.xlsx") && !!ctx);
    if (!canFallbackToLocalSheet) {
      throw err;
    }
    const blob = buildStandaloneXlsx(path, ctx);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name.endsWith(".xlsx") ? name : name + ".xlsx";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
