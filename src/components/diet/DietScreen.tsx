"use client";
import {
  useEffect,
  useRef,
  useState } from "react";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Leaf,
} from "lucide-react";
import { usePortal } from "../portal-context";
import { apiBase } from "@/lib/api";
import { request, download, today, Item, units } from "./shared";
import { useNutrition } from "@/hooks/useNutrition";
import { searchFoods, searchJuices } from "@/services/firebase/foodService";
import "./diet.css";
import CareWorkspace, {
  type DailyEntry,
  type DailyExtra,
  type DailyResolvedSummary,
} from "../care/CareWorkspace";

type Entry = DailyEntry;
type Extra = DailyExtra;
type ResolvedMealSummary = DailyResolvedSummary;

function extractSmartQtyUnit(text: string): { quantity: number | null; unit: string } {
  const s = String(text || "").trim();
  if (!s) return { quantity: null, unit: "g" };
  const patterns: Array<{ re: RegExp; unit: string }> = [
    { re: /\b(\d+(?:\.\d+)?)\s*(?:ml|millilitres?|milliliters?)\b/i, unit: "ml" },
    { re: /\b(\d+(?:\.\d+)?)\s*(?:liters?|litres?|l)\b/i, unit: "liter" },
    { re: /\b(\d+(?:\.\d+)?)\s*(?:gm|gms|grams?|g)\b/i, unit: "g" },
    { re: /\b(\d+(?:\.\d+)?)\s*(?:tbsps?|tbs|tablespoons?)\b/i, unit: "tbsp" },
    { re: /\b(\d+(?:\.\d+)?)\s*(?:tsps?|teaspoons?)\b/i, unit: "tsp" },
    { re: /\b(\d+(?:\.\d+)?)\s*(?:cups?)\b/i, unit: "cup" },
    { re: /\b(\d+(?:\.\d+)?)\s*(?:pieces?|pcs?|nos?)\b/i, unit: "piece" },
  ];
  for (const { re, unit } of patterns) {
    const m = s.match(re);
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n) && n > 0) return { quantity: n, unit };
    }
  }
  const piecePrefix = s.match(
    /^(\d+(?:\.\d+)?)\s+(?:whole\s+)?(egg|eggs|idli|idly|dosa|dosai|chapati|roti|phulka|paratha|poori|puri|vada|vadai|banana|apple|guava|orange|dates?)\b/i,
  );
  if (piecePrefix) {
    const n = Number(piecePrefix[1]);
    if (Number.isFinite(n) && n > 0) return { quantity: n, unit: "piece" };
  }
  if (/\b(juice|water|lassi|chaas|sharbat|sarbath|milk|tea|coffee|ilaneer|elaneer|rasam)\b/i.test(s)) {
    return { quantity: null, unit: "ml" };
  }
  return { quantity: null, unit: "g" };
}

type Daily = {
  items?: Item[];
  plan: null | {
    id: string;
    title: string;
    category_name: string;
    items: Item[];
  };
  report: null | {
    entries: Entry[];
    extras: Extra[];
    submitted_at: string | null;
  };
};

function addDaysStr(iso: string, days: number): string {
  const dt = new Date(iso + "T00:00:00Z");
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function mondayOf(iso: string): string {
  const dt = new Date(iso + "T00:00:00Z");
  const monOffset = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - monOffset);
  return dt.toISOString().slice(0, 10);
}

async function compressMealImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/") && !/\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name)) {
    throw new Error("Please select a valid image file (JPG, PNG, or WebP).");
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
  return new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1024;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      } else if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(dataUrl)) {
        resolve(dataUrl);
      } else {
        reject(new Error("Unsupported photo format. Please upload a JPG, PNG, or WebP image."));
      }
    };
    img.onerror = () => {
      if (/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(dataUrl)) {
        resolve(dataUrl);
      } else {
        reject(new Error("Unsupported photo format. Please upload a JPG, PNG, or WebP image."));
      }
    };
    img.src = dataUrl;
  });
}

function numOrNull(v: string): number | null {
  if (v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export default function DietScreen() {
  const { demo, user } = usePortal();
  const { computeFoodNutrition } = useNutrition();
  const [date, setDate] = useState(today());
  const [data, setData] = useState<Daily | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [extras, setExtras] = useState<Extra[]>([]);
  const [expandedNutrition, setExpandedNutrition] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [changed, setChanged] = useState(false);
  const changedRef = useRef(false);
  changedRef.current = changed;
  const [confirmed, setConfirmed] = useState(false);
  const [scanningExtra, setScanningExtra] = useState<number | null>(null);
  const [scanningEntryId, setScanningEntryId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setBusy(true);
    setData(null);
    setError("");
    setMessage("");
    setConfirmed(false);
    request("/today?date=" + date)
      .then((d) => {
        if (active) {
          setData(d);
          setEntries(d.report?.entries || []);
          setExtras(d.report?.extras || []);
          setChanged(false);
        }
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    const onFocusRefresh = () => {
      if (changedRef.current) return;
      void request("/today?date=" + date)
        .then((d) => {
          if (active && !changedRef.current) {
            setData(d);
            setEntries(d.report?.entries || []);
            setExtras(d.report?.extras || []);
          }
        })
        .catch(() => {});
    };
    window.addEventListener("focus", onFocusRefresh);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocusRefresh);
    };
  }, [date, demo]);

  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (changed) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [changed]);

  const locked = !!data?.report?.submitted_at;
  const future = date > today();
  const past = date < today();

  const [mealPreviews, setMealPreviews] = useState<
    Record<string, ResolvedMealSummary>
  >({});

  function formatChangedTargetText(en: Entry, planItem?: Item): string {
    if (en.status !== "changed") {
      return `${planItem?.food || ""} ${planItem?.planned || ""}`.trim();
    }
    const baseFood = String(en.replacement_food || en.note || "").trim();
    const basePart =
      baseFood && en.quantity != null && Number(en.quantity) > 0
        ? `${en.quantity} ${en.unit || "g"} ${baseFood}`.trim()
        : baseFood;
    const sides = (en.side_foods || [])
      .filter((sf) => sf && String(sf.food || "").trim())
      .map((sf) => {
        const f = String(sf.food || "").trim();
        const q =
          sf.quantity != null && Number(sf.quantity) > 0
            ? Number(sf.quantity)
            : null;
        return q != null ? `${q} ${sf.unit || "g"} ${f}`.trim() : f;
      });
    if (sides.length > 0) {
      return [basePart, ...sides].filter(Boolean).join(" + ");
    }
    return baseFood || `${planItem?.food || ""} ${planItem?.planned || ""}`.trim();
  }

  async function resolveIndbNutrition(
    foodText: string,
    quantity: number | null | undefined,
    unit: string,
  ): Promise<ResolvedMealSummary | null> {
    const clean = String(foodText || "").trim();
    if (!clean) return null;
    const qty = quantity != null && quantity > 0 ? quantity : null;

    if (!demo) {
      try {
        const res = await fetch(apiBase() + "/nutrition/resolve-meal", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", "X-Portal": "client" },
          body: JSON.stringify({ foodText: clean, quantity: qty, unit: unit || "g" }),
          signal: AbortSignal.timeout(8000),
        });
        if (res.ok) {
          const payload = await res.json();
          if (payload?.matched && payload?.nutrition) {
            return {
              calories: payload.nutrition.calories ?? null,
              protein: payload.nutrition.protein ?? null,
              carbs: payload.nutrition.carbs ?? null,
              fat: payload.nutrition.fat ?? null,
              fiber: payload.nutrition.fiber ?? null,
              matchedFoods: Array.isArray(payload.nutrition.matchedFoods)
                ? payload.nutrition.matchedFoods
                : undefined,
            };
          }
        }
      } catch {
        // Fallback to local INDB client calculation
      }
    }

    try {
      const juiceHits = await searchJuices(clean, 3, demo);
      const searchRes = juiceHits.length
        ? { items: juiceHits }
        : await searchFoods({ searchQuery: clean, pageSize: 3 });
      const food = searchRes.items[0];
      if (!food || qty === null) return null;
      const { calculation } = computeFoodNutrition(
        { ...food, foodName: `${food.foodName || food.name || ""} (${clean})`.trim() },
        qty,
        unit || "g",
      );
      if (!calculation) return null;
      const round2 = (v: number | null) =>
        v == null ? null : Math.round(v * 100) / 100;
      return {
        calories: round2(calculation.nutrients.energy_kcal),
        protein: round2(calculation.nutrients.protein_g),
        carbs: round2(calculation.nutrients.carb_g),
        fat: round2(calculation.nutrients.fat_g),
        fiber: round2(calculation.nutrients.fibre_g),
      };
    } catch {
      return null;
    }
  }

  async function enrichEntriesAndExtrasWithIndb(
    rawEntries: Entry[],
    rawExtras: Extra[],
  ): Promise<{ entries: Entry[]; extras: Extra[] }> {
    const nextEntries = await Promise.all(
      rawEntries.map(async (en) => {
        if (en.status === "skipped") return en;
        const hasAnyMacro =
          en.calories != null ||
          en.protein != null ||
          en.carbs != null ||
          en.fat != null ||
          en.fiber != null;
        if (hasAnyMacro) return en;
        const planItem = items.find((i) => i.id === en.id);
        const targetFood = formatChangedTargetText(en, planItem);
        const calc = await resolveIndbNutrition(targetFood, en.quantity, en.unit);
        if (!calc) return en;
        return {
          ...en,
          calories: calc.calories,
          protein: calc.protein,
          carbs: calc.carbs,
          fat: calc.fat,
          fiber: calc.fiber,
        };
      }),
    );

    const nextExtras = await Promise.all(
      rawExtras.map(async (ex) => {
        const hasAnyMacro =
          ex.calories != null ||
          ex.protein != null ||
          ex.carbs != null ||
          ex.fat != null ||
          ex.fiber != null;
        if (hasAnyMacro || !ex.food || !(ex.quantity > 0)) return ex;
        const calc = await resolveIndbNutrition(ex.food, ex.quantity, ex.unit);
        if (!calc) return ex;
        return { ...ex, ...calc };
      }),
    );

    return { entries: nextEntries, extras: nextExtras };
  }

  useEffect(() => {
    const changedItems = entries.filter(
      (en) =>
        en.status === "changed" &&
        (String(en.replacement_food || "").trim() ||
          (en.side_foods || []).some((sf) => String(sf.food || "").trim())),
    );
    if (!changedItems.length) {
      setMealPreviews({});
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const next: Record<string, ResolvedMealSummary> = {};
      await Promise.all(
        changedItems.map(async (en) => {
          const planItem = items.find((it) => it.id === en.id);
          const targetFood = formatChangedTargetText(en, planItem);
          if (!targetFood) return;
          const res = await resolveIndbNutrition(targetFood, en.quantity, en.unit);
          if (res) next[en.id] = res;
        }),
      );
      if (!cancelled) setMealPreviews(next);
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [entries, demo]);

  useEffect(() => {
    if (!changed || locked || future || !data?.plan?.id) return;
    const planId = data.plan.id;
    const timer = window.setTimeout(async () => {
      try {
        const enriched = await enrichEntriesAndExtrasWithIndb(entries, extras);
        await request("/report", "PUT", {
          date,
          plan_id: planId,
          entries: enriched.entries,
          extras: enriched.extras,
          submit: false,
        });
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("chatheal-diet-updated"));
        }
      } catch {}
    }, 700);
    return () => window.clearTimeout(timer);
  }, [changed, locked, future, data?.plan?.id, date, entries, extras]);
  const dayIdx = (new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7;
  const rawItems: Item[] = Array.isArray(data?.items)
    ? data.items
    : (data?.plan?.items || []).filter(
        (i: any) => i.day === undefined || Number(i.day) === dayIdx,
      );
  const items = rawItems.filter(
    (item, idx, arr) =>
      arr.findIndex(
        (x) =>
          x.id === item.id ||
          (x.meal === item.meal && x.food === item.food && x.planned === item.planned),
      ) === idx,
  );

  function edit(id: string, patch: Partial<Entry>) {
    setChanged(true);
    setConfirmed(false);
    const shouldClearMacros =
      ("quantity" in patch ||
        "unit" in patch ||
        "replacement_food" in patch ||
        "side_foods" in patch) &&
      !("calories" in patch);
    setEntries((old) => {
      const found = old.find((e) => e.id === id) || {
        id,
        status: "planned" as const,
        quantity: null,
        unit: "g",
        note: "",
      };
      return [
        ...old.filter((e) => e.id !== id),
        {
          ...found,
          ...(shouldClearMacros
            ? { calories: null, protein: null, carbs: null, fat: null, fiber: null }
            : {}),
          ...patch,
        },
      ];
    });
  }

  function updateExtra(index: number, patch: Partial<Extra>) {
    setChanged(true);
    setConfirmed(false);
    const shouldClearMacros =
      ("food" in patch || "quantity" in patch || "unit" in patch) &&
      !("calories" in patch);
    setExtras((old) =>
      old.map((x, j) =>
        j === index
          ? {
              ...x,
              ...(shouldClearMacros
                ? { calories: null, protein: null, carbs: null, fat: null, fiber: null }
                : {}),
              ...patch,
            }
          : x,
      ),
    );
  }

  async function analyzeFoodImage(image: string) {
    const baseUrl = apiBase();
    const response = await fetch(baseUrl + "/diet/food-scan", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Portal": "client",
      },
      body: JSON.stringify({ image }),
      signal: AbortSignal.timeout(60000),
    });
    const rawText = await response.text().catch(() => "");
    let payload: any = {};
    try {
      payload = rawText ? JSON.parse(rawText) : {};
    } catch {}
    if (response.status === 401) {
      throw new Error(
        "Session not authenticated on backend. Please sign out and sign in again with your live account.",
      );
    }
    if (!response.ok || !payload?.success || !payload?.data) {
      throw new Error(
        payload?.error ||
          (response.status >= 500
            ? `Food analysis server error (HTTP ${response.status}). Please try again.`
            : "Could not analyze this food image."),
      );
    }
    return payload.data;
  }

  async function lookupFoodByName(query: string) {
    const baseUrl = apiBase();
    const response = await fetch(baseUrl + "/diet/food-lookup", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Portal": "client",
      },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(15000),
    });
    const rawText = await response.text().catch(() => "");
    let payload: any = {};
    try {
      payload = rawText ? JSON.parse(rawText) : {};
    } catch {}
    if (response.status === 401) {
      throw new Error(
        "Session not authenticated on backend. Please sign out and sign in again with your live account.",
      );
    }
    if (!response.ok || !payload?.success || !payload?.data) {
      throw new Error(
        payload?.error ||
          (response.status >= 500
            ? `Food lookup server error (HTTP ${response.status}). Please try again.`
            : "Could not find nutrition for that dish."),
      );
    }
    return payload.data;
  }

  async function lookupEntryFood(itemId: string, query: string) {
    if (!query.trim()) return;
    setScanningEntryId(itemId);
    setError("");
    setMessage("");
    try {
      const n = await lookupFoodByName(query);
      edit(itemId, {
        ...(n.portionGrams != null ? { quantity: n.portionGrams, unit: "g" } : {}),
        calories: n.calories,
        protein: n.protein,
        carbs: n.carbs,
        fat: n.fat,
        fiber: n.fiber,
      });
      setMessage(
        `Matched ${n.foodName} (${Math.round(n.calories ?? 0)} kcal • P:${n.protein}g • C:${n.carbs}g • F:${n.fat}g • Fiber:${n.fiber}g).`,
      );
    } catch (err) {
      setError((err as Error)?.message || "Food lookup failed.");
    } finally {
      setScanningEntryId(null);
    }
  }

  async function scanEntryFood(itemId: string, image: string) {
    setScanningEntryId(itemId);
    setError("");
    setMessage("");
    try {
      const n = await analyzeFoodImage(image);
      setChanged(true);
      setConfirmed(false);
      setEntries((old) =>
        old.map((entry) => {
          if (entry.id !== itemId) return entry;
          return {
            ...entry,
            ...(entry.status === "changed" && n.foodName
              ? { replacement_food: n.foodName }
              : {}),
            ...(n.portionGrams != null
              ? { quantity: n.portionGrams, unit: "g" }
              : {}),
            calories: n.calories,
            protein: n.protein,
            carbs: n.carbs,
            fat: n.fat,
            fiber: n.fiber,
          };
        }),
      );
      const assumptions = Array.isArray(n.assumptions)
        ? n.assumptions.join(" ")
        : "";
      setMessage(
        `AI detected ${n.foodName || "meal"} (${Math.round(n.calories ?? 0)} kcal). Please review the nutrition values before saving your report.` +
          (assumptions ? " AI assumptions: " + assumptions : ""),
      );
    } catch (err) {
      setError(
        (err as Error)?.message ||
          "Food image analysis failed. Please try again.",
      );
    } finally {
      setScanningEntryId(null);
    }
  }

  async function scanExtraFood(index: number, image: string) {
    setScanningExtra(index);
    setError("");
    setMessage("");
    try {
      const n = await analyzeFoodImage(image);
      updateExtra(index, {
        food: n.foodName,
        quantity: n.portionGrams,
        unit: "g",
        calories: n.calories,
        protein: n.protein,
        carbs: n.carbs,
        fat: n.fat,
        fiber: n.fiber,
      });
      const assumptions = Array.isArray(n.assumptions)
        ? n.assumptions.join(" ")
        : "";
      setMessage(
        `AI detected ${n.foodName || "food"} (${Math.round(n.calories ?? 0)} kcal). Please review the food name, portion and values before saving your report.` +
          (assumptions ? " AI assumptions: " + assumptions : ""),
      );
    } catch (err) {
      setError(
        (err as Error)?.message ||
          "Food image analysis failed. Please try again.",
      );
    } finally {
      setScanningExtra(null);
    }
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function save(submit: boolean) {
    if (!data?.plan) return;
    const enriched = await enrichEntriesAndExtrasWithIndb(entries, extras);
    await request("/report", "PUT", {
      date,
      plan_id: data.plan.id,
      entries: enriched.entries,
      extras: enriched.extras,
      submit,
    });
    setChanged(false);
    const d = await request("/today?date=" + date);
    setData(d);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("chatheal-diet-updated"));
    }
    setMessage(
      submit
        ? "Submitted. Your coach can now view and download your report."
        : "Draft saved. Return later to finish and submit.",
    );
  }

  const firstName = (user?.name || "there").split(" ")[0];

  return (
    <section className="diet">
      {/* Luxury Hero & Date Selector Card */}
      <div className="diet-card diet-hero-card">
        <div className="diet-hero-top">
          <span className="pill">
            <Leaf size={12} />
            <span>Your Daily Meal Plan</span>
          </span>
          <h2>One meal at a time, {firstName}.</h2>
          <p className="hint">
            Follow your coach’s daily meal plan. Upload a meal photo and enter
            the grams/quantity you ate — your coach will review and publish your
            nutrition totals.
          </p>
        </div>

        <div className="diet-date-toolbar">
          <label className="diet-date-field">
            <span className="diet-date-label">
              <Calendar size={13} />
              <span>Plan date · India time</span>
            </span>
            <input
              disabled={busy}
              type="date"
              value={date}
              onChange={(e) => {
                if (
                  !changed ||
                  window.confirm(
                    "Leave unsaved entries? Use Save draft to keep them.",
                  )
                )
                  setDate(e.target.value);
              }}
            />
          </label>

          <button
            type="button"
            className="diet-today-btn"
            disabled={busy || date === today()}
            onClick={() => {
              if (!changed || window.confirm("Leave unsaved entries?"))
                setDate(today());
            }}
          >
            <Clock size={14} />
            <span>Today</span>
          </button>

          {data?.plan && (
            <span className="pill pill-category">{data.plan.category_name}</span>
          )}
        </div>

        <CareWorkspace
          selectedDate={date}
          embedded
          onDateChange={(nextD) => {
            if (!changed || window.confirm("Leave unsaved entries?"))
              setDate(nextD);
          }}
          dailyLog={{
            planId: data?.plan?.id || "",
            planTitle: data?.plan?.title || "",
            items,
            entries,
            extras,
            locked,
            future,
            past,
            busy,
            changed,
            confirmed,
            mealPreviews,
            units,
            demo,
            onTickPlanned: (planItem) => {
              const existing = entries.find((x) => x.id === planItem.id);
              if (existing?.status === "planned") {
                setChanged(true);
                setConfirmed(false);
                setEntries((old) => old.filter((e) => e.id !== planItem.id));
                return;
              }
              const smart = extractSmartQtyUnit(
                `${planItem.food || ""} ${planItem.planned || ""}`,
              );
              edit(planItem.id, {
                status: "planned",
                quantity: existing?.quantity ?? smart.quantity,
                unit: existing?.unit || smart.unit || "g",
                replacement_food: "",
                side_foods: [],
              });
            },
            onTickAllMeal: (mealItems) => {
              setChanged(true);
              setConfirmed(false);
              setEntries((old) => {
                const map = new Map(old.map((e) => [e.id, e]));
                const allTicked = mealItems.every(
                  (mi) => map.get(mi.id)?.status === "planned",
                );
                if (allTicked) {
                  mealItems.forEach((mi) => map.delete(mi.id));
                } else {
                  for (const mi of mealItems) {
                    const prev = map.get(mi.id);
                    const smart = extractSmartQtyUnit(
                      `${mi.food || ""} ${mi.planned || ""}`,
                    );
                    map.set(mi.id, {
                      id: mi.id,
                      status: "planned",
                      quantity: prev?.quantity ?? smart.quantity,
                      unit: prev?.unit || smart.unit || "g",
                      note: prev?.note || "",
                      image: prev?.image,
                      replacement_food: "",
                      side_foods: [],
                    });
                  }
                }
                return Array.from(map.values());
              });
            },
            onEditEntry: edit,
            onClearEntry: (id) => {
              setChanged(true);
              setConfirmed(false);
              setEntries((old) => old.filter((e) => e.id !== id));
            },
            onUpdateExtra: updateExtra,
            onAddExtra: () => {
              setChanged(true);
              setConfirmed(false);
              setExtras((old) => [...old, { food: "", quantity: 0, unit: "g" }]);
            },
            onRemoveExtra: (idx) => {
              setChanged(true);
              setConfirmed(false);
              setExtras((old) => old.filter((_, j) => j !== idx));
            },
            onSetConfirmed: setConfirmed,
            onSave: (submit) => void run(() => save(submit)),
            onUploadPhoto: async (target, image) => {
              if (!data?.plan?.id) return;
              await run(async () => {
                await request("/report/photo", "PUT", {
                  date,
                  plan_id: data.plan!.id,
                  entry_id: target.entryId,
                  extra_index: target.extraIndex,
                  image,
                });
                if (target.entryId) {
                  setEntries((old) =>
                    old.map((e) =>
                      e.id === target.entryId
                        ? { ...e, image: image || undefined }
                        : e,
                    ),
                  );
                } else if (target.extraIndex !== undefined) {
                  setExtras((old) =>
                    old.map((x, idx) =>
                      idx === target.extraIndex
                        ? { ...x, image: image || undefined }
                        : x,
                    ),
                  );
                }
                if (typeof window !== "undefined") {
                  window.dispatchEvent(new CustomEvent("chatheal-diet-updated"));
                }
                setMessage(image ? "Meal photo uploaded and saved." : "Meal photo removed.");
              });
            },
            onDownloadReport: () => {
              const cleanClient = String(user?.name || "Client")
                .trim()
                .replace(/[\\/:*?"<>|]+/g, "")
                .replace(/\s+/g, "-");
              const filename = `${cleanClient || "Client"}-food-report-${date}.xlsx`;
              void run(() =>
                download("/my-report.xlsx?date=" + date, filename, {
                  clientName: user?.name || "Client",
                  categoryName: data?.plan?.category_name || "",
                  planTitle: data?.plan?.title || "",
                  date,
                  items,
                  entries,
                  extras,
                  demo,
                }),
              );
            },
            onCompressPhoto: compressMealImage,
            onError: setError,
          }}
        />
      </div>

      {/* Status Messages */}
      {error && (
        <div role="alert" className="message error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}
      {message && (
        <div role="status" className="message">
          <CheckCircle2 size={18} />
          <span>{message}</span>
        </div>
      )}
      {busy && (
        <div role="status" className="diet-loading-pill">
          <Clock size={14} />
          <span>Loading your meal plan…</span>
        </div>
      )}
    </section>
  );
}
