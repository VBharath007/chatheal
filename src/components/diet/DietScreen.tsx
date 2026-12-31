"use client";
import {
  useEffect,
  useRef,
  useState } from "react";
import {
  AlertCircle,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileSpreadsheet,
  Flame,
  Plus,
  Trash2,
  Utensils,
  X,
  Leaf,
} from "lucide-react";
import { usePortal } from "../portal-context";
import { apiBase } from "@/lib/api";
import { request, download, today, Item, units } from "./shared";
import { useNutrition } from "@/hooks/useNutrition";
import { searchFoods, searchJuices } from "@/services/firebase/foodService";
import "./diet.css";
import CareWorkspace from "../care/CareWorkspace";
import IndbFoodAutocomplete from "./IndbFoodAutocomplete";

type SideFood = {
  food: string;
  quantity: number | null;
  unit: string;
};

type Entry = {
  id: string;
  status: "planned" | "changed" | "skipped";
  quantity: number | null;
  unit: string;
  note: string;
  replacement_food?: string;
  side_foods?: SideFood[];
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  fiber?: number | null;
  image?: string;
};

type ResolvedMealSummary = {
  calories: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  fiber: number | null;
  matchedFoods?: Array<{
    code?: string;
    name: string;
    weightGrams?: number;
    calories?: number | null;
    protein?: number | null;
    carbs?: number | null;
    fat?: number | null;
    fiber?: number | null;
  }>;
};

type Extra = {
  food: string;
  quantity: number;
  unit: string;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  fiber?: number | null;
  note?: string;
  image?: string;
};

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

        {/* 7-Day Week Switcher with Previous / Next Week */}
        {(() => {
          const viewMonday = mondayOf(date);
          const switchDate = (nextD: string) => {
            if (!changed || window.confirm("Leave unsaved entries?")) setDate(nextD);
          };
          const prevWeekMonday = addDaysStr(viewMonday, -7);
          const nextWeekMonday = addDaysStr(viewMonday, 7);
          return (
            <div className="diet-week-bar">
              <button
                type="button"
                className="diet-week-arrow diet-week-arrow-desktop"
                aria-label="Previous week"
                title="Previous week"
                onClick={() => switchDate(prevWeekMonday)}
              >
                <ChevronLeft size={18} strokeWidth={2.4} />
              </button>

              <div className="diet-week-days">
                {Array.from({ length: 7 }, (_, i) => {
                  const t = today();
                  const dStr = addDaysStr(viewMonday, i);
                  const dObj = new Date(dStr + "T00:00:00Z");
                  const shortDay = dObj.toLocaleDateString("en-IN", {
                    weekday: "short",
                    timeZone: "UTC",
                  });
                  const isSelected = dStr === date;
                  const isToday = dStr === t;
                  const isFuture = dStr > t;
                  return (
                    <button
                      key={dStr}
                      type="button"
                      onClick={() => switchDate(dStr)}
                      style={{
                        padding: "7px 12px",
                        borderRadius: "999px",
                        border: isSelected
                          ? "1px solid #0d7261"
                          : "1px solid #d5e2d8",
                        background: isSelected
                          ? "#0d7261"
                          : isToday
                            ? "#ecfdf5"
                            : "#ffffff",
                        color: isSelected
                          ? "#ffffff"
                          : isFuture
                            ? "#94a3b8"
                            : "#16302b",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {shortDay} {dObj.getUTCDate()}
                      {isToday ? " (Today)" : ""}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="diet-week-arrow diet-week-arrow-desktop"
                aria-label="Next week"
                title="Next week"
                onClick={() => switchDate(nextWeekMonday)}
              >
                <ChevronRight size={18} strokeWidth={2.4} />
              </button>

              <div className="diet-week-mobile-nav">
                <button
                  type="button"
                  className="diet-week-mobile-btn"
                  onClick={() => switchDate(prevWeekMonday)}
                >
                  <ChevronLeft size={15} />
                  <span>Before Week</span>
                </button>
                <button
                  type="button"
                  className="diet-week-mobile-btn"
                  onClick={() => switchDate(nextWeekMonday)}
                >
                  <span>Next Week</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          );
        })()}

        <CareWorkspace
          selectedDate={date}
          embedded
          onDateChange={(nextD) => {
            if (!changed || window.confirm("Leave unsaved entries?"))
              setDate(nextD);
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

      {/* Empty Plan State */}
      {data && !data.plan && (
        <div className="diet-card diet-empty-card">
          <div className="diet-empty-icon">
            <Utensils size={26} />
          </div>
          <h3>No plan assigned for this date</h3>
          <p>
            Your coach hasn’t published a meal plan for{" "}
            <strong>{date}</strong> yet. Select another date above or reach out
            to your coach to activate your schedule.
          </p>
        </div>
      )}

      {/* Active Diet Plan */}
      {data?.plan && (
        <>
          <div className="diet-card">
            <div className="diet-plan-header">
              <div>
                <h3 style={{ margin: 0 }}>{data.plan.title}</h3>
              </div>
              <span className="pill">
                {locked
                  ? "Submitted"
                  : future
                    ? "Preview"
                    : `${entries.length} / ${items.length} foods recorded`}
              </span>
            </div>

            {locked && (
              <p className="hint spaced">
                Submitted reports are locked so your coach’s report stays
                consistent.
              </p>
            )}
            {past && (
              <p className="hint spaced" style={{ color: "#b45309", fontWeight: 600 }}>
                Past day — view only. You can only log or edit today&apos;s meals.
              </p>
            )}
            {future && (
              <p className="hint spaced" style={{ color: "#64748b", fontWeight: 600 }}>
                Future day — preview only. Recording unlocks on {date}.
              </p>
            )}
            {!items.length && (
              <p className="hint spaced">No meals planned for this day.</p>
            )}

            <fieldset disabled={busy || locked || future || past}>
              {Array.from(new Set(items.map((i) => i.meal))).map((meal) => (
                <div key={meal} className="diet-meal-section">
                  <h4 className="diet-meal-heading">
                    <Utensils size={14} />
                    <span>{meal}</span>
                  </h4>
                  {items
                    .filter((i) => i.meal === meal)
                    .map((i) => {
                      const e = entries.find((x) => x.id === i.id);
                      const hasNutritionData =
                        !!e?.image ||
                        !!e?.replacement_food;
                      const showNutritionBox =
                        e?.status === "changed" ||
                        !!expandedNutrition[i.id] ||
                        hasNutritionData;

                      return (
                        <div className="item" key={i.id}>
                          <b className="diet-item-title">{i.food}</b>
                          <p className="hint">
                            Planned:{" "}
                            {i.planned ||
                              "Follow the instructions above; no separate quantity specified."}
                          </p>
                          <div className="diet-status-group">
                            {[
                              ["planned", "✓ As planned"],
                              ["changed", "Change / Hotel food"],
                              ["skipped", "Not eaten"],
                            ].map(([v, l]) => (
                              <button
                                key={v}
                                type="button"
                                aria-pressed={e?.status === v}
                                onClick={() => {
                                  const nextStatus = v as Entry["status"];
                                  const leavingChanged =
                                    e?.status === "changed" &&
                                    nextStatus !== "changed";
                                  if (leavingChanged || nextStatus === "skipped") {
                                    edit(i.id, {
                                      status: nextStatus,
                                      quantity: null,
                                      replacement_food: "",
                                      calories: null,
                                      protein: null,
                                      carbs: null,
                                      fat: null,
                                      fiber: null,
                                      image: "",
                                    });
                                    setExpandedNutrition((prev) => ({
                                      ...prev,
                                      [i.id]: false,
                                    }));
                                  } else {
                                    edit(i.id, {
                                      status: nextStatus,
                                      quantity:
                                        nextStatus === "changed"
                                          ? (e?.quantity ?? null)
                                          : null,
                                    });
                                  }
                                }}
                              >
                                {l}
                              </button>
                            ))}
                          </div>

                          {e && e.status !== "skipped" && (
                            <div className="diet-qty-row">
                              <label>
                                Amount eaten (grams / units)
                                <input
                                  type="number"
                                  min="0.01"
                                  max="100000"
                                  step="any"
                                  placeholder="e.g. 200"
                                  value={e.quantity ?? ""}
                                  onChange={(ev) =>
                                    edit(i.id, {
                                      quantity: ev.target.value
                                        ? Number(ev.target.value)
                                        : null,
                                    })
                                  }
                                />
                              </label>
                              <label>
                                Unit
                                <select
                                  value={e.unit}
                                  onChange={(ev) =>
                                    edit(i.id, { unit: ev.target.value })
                                  }
                                >
                                  {units.map((u) => (
                                    <option key={u}>{u}</option>
                                  ))}
                                </select>
                              </label>
                            </div>
                          )}

                          {e && e.status !== "skipped" && !showNutritionBox && (
                            <div className="spaced">
                              <button
                                type="button"
                                className="diet-photo-toggle-btn"
                                onClick={() =>
                                  setExpandedNutrition((prev) => ({
                                    ...prev,
                                    [i.id]: true,
                                  }))
                                }
                              >
                                <Camera size={14} />
                                <span>Add Meal Photo</span>
                              </button>
                            </div>
                          )}

                          {e && e.status !== "skipped" && showNutritionBox && (
                            <div className="diet-nutrition-box">
                              <div className="diet-nutrition-header">
                                <span className="diet-nutrition-title">
                                  <Camera size={14} />
                                  <span>Meal Photo</span>
                                </span>
                                {hasNutritionData ? (
                                  <button
                                    type="button"
                                    className="diet-photo-toggle-btn"
                                    onClick={() => {
                                      edit(i.id, {
                                        replacement_food: "",
                                        image: "",
                                      });
                                      if (e.status !== "changed") {
                                        setExpandedNutrition((prev) => ({
                                          ...prev,
                                          [i.id]: false,
                                        }));
                                      }
                                    }}
                                  >
                                    Clear photo
                                  </button>
                                ) : (
                                  e.status !== "changed" && (
                                    <button
                                      type="button"
                                      className="diet-photo-toggle-btn"
                                      onClick={() =>
                                        setExpandedNutrition((prev) => ({
                                          ...prev,
                                          [i.id]: false,
                                        }))
                                      }
                                    >
                                      Hide
                                    </button>
                                  )
                                )}
                              </div>

                              {e.status === "changed" && (
                                <>
                                  <IndbFoodAutocomplete
                                    label="What food did you eat? (Hotel / Replacement food)"
                                    maxLength={300}
                                    placeholder="e.g. idli, sambar, amla juice, இளநீர், poosani"
                                    value={e.replacement_food || ""}
                                    quantity={e.quantity}
                                    unit={e.unit || "g"}
                                    demo={demo}
                                    disabled={busy || locked || future || past}
                                    onSelectOption={(opt) => {
                                      if (
                                        opt.kind === "juice" &&
                                        (!e.unit || e.unit === "g" || e.unit === "piece")
                                      ) {
                                        edit(i.id, { unit: "ml" });
                                      }
                                    }}
                                    onChange={(nextFood) =>
                                      edit(i.id, {
                                        replacement_food: nextFood,
                                      })
                                    }
                                  />

                                  {(e.side_foods || []).length > 0 && (
                                    <div className="diet-side-foods-list">
                                      {(e.side_foods || []).map((sf, sIdx) => (
                                        <div key={sIdx} className="diet-side-food-row">
                                          <IndbFoodAutocomplete
                                            label={`Side / Extra item #${sIdx + 1}`}
                                            maxLength={300}
                                            placeholder="e.g. Sambar, Chutney, Curd, Juice"
                                            value={sf.food || ""}
                                            quantity={sf.quantity}
                                            unit={sf.unit || "g"}
                                            demo={demo}
                                            disabled={busy || locked || future || past}
                                            onSelectOption={(opt) => {
                                              if (
                                                opt.kind === "juice" &&
                                                (!sf.unit || sf.unit === "g" || sf.unit === "piece")
                                              ) {
                                                const nextSides = (e.side_foods || []).map(
                                                  (row, idx) =>
                                                    idx === sIdx
                                                      ? { ...row, unit: "ml" }
                                                      : row,
                                                );
                                                edit(i.id, { side_foods: nextSides });
                                              }
                                            }}
                                            onChange={(nextFood) => {
                                              const nextSides = (e.side_foods || []).map(
                                                (row, idx) =>
                                                  idx === sIdx
                                                    ? { ...row, food: nextFood }
                                                    : row,
                                              );
                                              edit(i.id, { side_foods: nextSides });
                                            }}
                                          />
                                          <div className="diet-side-qty-controls">
                                            <label>
                                              Qty
                                              <input
                                                type="number"
                                                min="0.01"
                                                step="any"
                                                placeholder="150"
                                                value={sf.quantity ?? ""}
                                                onChange={(ev) => {
                                                  const num = Number(ev.target.value);
                                                  const nextSides = (e.side_foods || []).map(
                                                    (row, idx) =>
                                                      idx === sIdx
                                                        ? {
                                                            ...row,
                                                            quantity:
                                                              Number.isFinite(num) && num > 0
                                                                ? num
                                                                : null,
                                                          }
                                                        : row,
                                                  );
                                                  edit(i.id, { side_foods: nextSides });
                                                }}
                                              />
                                            </label>
                                            <label>
                                              Unit
                                              <select
                                                value={sf.unit || "ml"}
                                                onChange={(ev) => {
                                                  const nextSides = (e.side_foods || []).map(
                                                    (row, idx) =>
                                                      idx === sIdx
                                                        ? { ...row, unit: ev.target.value }
                                                        : row,
                                                  );
                                                  edit(i.id, { side_foods: nextSides });
                                                }}
                                              >
                                                {units.map((u) => (
                                                  <option key={u}>{u}</option>
                                                ))}
                                              </select>
                                            </label>
                                            <button
                                              type="button"
                                              className="diet-photo-remove"
                                              aria-label="Remove side food"
                                              onClick={() => {
                                                const nextSides = (e.side_foods || []).filter(
                                                  (_, idx) => idx !== sIdx,
                                                );
                                                edit(i.id, { side_foods: nextSides });
                                              }}
                                            >
                                              <X size={13} />
                                              <span>Remove</span>
                                            </button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  <div className="diet-side-actions">
                                    <button
                                      type="button"
                                      className="diet-side-add-btn"
                                      disabled={(e.side_foods || []).length >= 15}
                                      onClick={() => {
                                        const nextSides = [
                                          ...(e.side_foods || []),
                                          { food: "", quantity: 150, unit: "ml" },
                                        ];
                                        edit(i.id, { side_foods: nextSides });
                                      }}
                                    >
                                      <Plus size={14} />
                                      <span>Add Side / Extra Food (e.g. Sambar, Chutney)</span>
                                    </button>
                                  </div>

                                  {(() => {
                                    const preview = mealPreviews[i.id];
                                    const cal = preview?.calories ?? e.calories;
                                    const pro = preview?.protein ?? e.protein;
                                    const carb = preview?.carbs ?? e.carbs;
                                    const fat = preview?.fat ?? e.fat;
                                    const fib = preview?.fiber ?? e.fiber;
                                    if (cal == null && pro == null && carb == null) return null;
                                    return (
                                      <div className="diet-combined-summary">
                                        <div className="diet-combined-head">
                                          <Flame size={14} />
                                          <span>
                                            Overall Meal Total:{" "}
                                            <strong>{cal ?? "—"} kcal</strong>
                                          </span>
                                          <span className="diet-combined-macros">
                                            P: {pro ?? "—"}g · C: {carb ?? "—"}g · F:{" "}
                                            {fat ?? "—"}g · Fib: {fib ?? "—"}g
                                          </span>
                                        </div>
                                        {preview?.matchedFoods &&
                                          preview.matchedFoods.length > 0 && (
                                            <div className="diet-combined-items">
                                              {preview.matchedFoods.map((mf, mIdx) => (
                                                <span
                                                  key={`${mf.code || mIdx}-${mIdx}`}
                                                  className="diet-combined-chip"
                                                >
                                                  {mf.name}
                                                  {mf.weightGrams
                                                    ? ` (${Math.round(mf.weightGrams * 10) / 10}g)`
                                                    : ""}
                                                  {mf.calories != null
                                                    ? `: ${mf.calories} kcal`
                                                    : ""}
                                                </span>
                                              ))}
                                            </div>
                                          )}
                                      </div>
                                    );
                                  })()}
                                </>
                              )}

                              <div className="diet-photo-row">
                                {!e.image ? (
                                  <label className="diet-photo-upload-btn">
                                    <Camera size={16} />
                                    <span>Upload Meal / Hotel Photo</span>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      style={{ display: "none" }}
                                      onChange={async (ev) => {
                                        const file = ev.target.files?.[0];
                                        ev.target.value = "";
                                        if (!file) return;
                                        try {
                                          const compressed =
                                            await compressMealImage(file);
                                          edit(i.id, { image: compressed });
                                        } catch (err) {
                                          setError((err as Error).message);
                                        }
                                      }}
                                    />
                                  </label>
                                ) : (
                                  <div className="diet-photo-preview-wrap">
                                    <img
                                      src={e.image}
                                      alt="Uploaded meal"
                                      className="diet-photo-thumb"
                                    />
                                    <button
                                      type="button"
                                      className="diet-photo-remove"
                                      onClick={() =>
                                        edit(i.id, { image: undefined })
                                      }
                                    >
                                      <X size={13} />
                                      <span>Remove photo</span>
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {e && (
                            <label className="spaced">
                              Note (optional)
                              <input
                                maxLength={1000}
                                placeholder="Replacement food, hotel name, reason, or preparation"
                                value={e.note}
                                onChange={(ev) =>
                                  edit(i.id, { note: ev.target.value })
                                }
                              />
                            </label>
                          )}
                        </div>
                      );
                    })}
                </div>
              ))}
            </fieldset>
          </div>

          {!!items.length && (
            <div className="diet-card">
              <h3>Anything extra? (Hotel / Outside Food)</h3>
              <p className="hint" style={{ marginBottom: "14px" }}>
                Ate outside at a hotel or had extra snacks? Add the food name,
                grams/quantity, and meal photo below.
              </p>
              <fieldset disabled={busy || locked || future || past}>
                {extras.map((e, i) => (
                  <div className="item" key={i}>
                    <div className="diet-extra-row">
                      <IndbFoodAutocomplete
                        label="Food name (e.g. Hotel Biryani / Idli / Juice)"
                        value={e.food}
                        maxLength={2000}
                        placeholder="Enter food or juice name (English / Tamil / Tanglish)"
                        quantity={e.quantity}
                        unit={e.unit || "g"}
                        demo={demo}
                        disabled={busy || locked || future || past}
                        onSelectOption={(opt) => {
                          if (
                            opt.kind === "juice" &&
                            (!e.unit || e.unit === "g" || e.unit === "piece")
                          ) {
                            updateExtra(i, { unit: "ml" });
                          }
                        }}
                        onChange={(nextFood) =>
                          updateExtra(i, { food: nextFood })
                        }
                      />
                      <label>
                        Quantity (Grams / Units)
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          placeholder="e.g. 250"
                          value={e.quantity || ""}
                          onChange={(ev) =>
                            updateExtra(i, {
                              quantity: Number(ev.target.value),
                            })
                          }
                        />
                      </label>
                      <label>
                        Unit
                        <select
                          value={e.unit}
                          onChange={(ev) =>
                            updateExtra(i, { unit: ev.target.value })
                          }
                        >
                          {units.map((u) => (
                            <option key={u}>{u}</option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setChanged(true);
                          setConfirmed(false);
                          setExtras(extras.filter((_, j) => j !== i));
                        }}
                      >
                        <Trash2 size={14} />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="diet-nutrition-box">
                      <div className="diet-nutrition-header">
                        <span className="diet-nutrition-title">
                          <Camera size={14} />
                          <span>Meal Photo</span>
                        </span>
                      </div>

                      <div className="diet-photo-row">
                        {!e.image ? (
                          <label className="diet-photo-upload-btn">
                            <Camera size={16} />
                            <span>Upload Meal / Hotel Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: "none" }}
                              onChange={async (ev) => {
                                const file = ev.target.files?.[0];
                                ev.target.value = "";
                                if (!file) return;
                                try {
                                  const compressed =
                                    await compressMealImage(file);
                                  updateExtra(i, { image: compressed });
                                } catch (err) {
                                  setError((err as Error).message);
                                }
                              }}
                            />
                          </label>
                        ) : (
                          <div className="diet-photo-preview-wrap">
                            <img
                              src={e.image}
                              alt="Uploaded extra meal"
                              className="diet-photo-thumb"
                            />
                            <button
                              type="button"
                              className="diet-photo-remove"
                              onClick={() => updateExtra(i, { image: undefined })}
                            >
                              <X size={13} />
                              <span>Remove photo</span>
                            </button>
                          </div>
                        )}
                      </div>

                      <label>
                        Note (optional)
                        <input
                          maxLength={1000}
                          placeholder="Hotel / restaurant details or preparation note"
                          value={e.note || ""}
                          onChange={(ev) =>
                            updateExtra(i, { note: ev.target.value })
                          }
                        />
                      </label>
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  disabled={extras.length >= 30}
                  onClick={() => {
                    setChanged(true);
                    setConfirmed(false);
                    setExtras([...extras, { food: "", quantity: 0, unit: "g" }]);
                  }}
                >
                  <Plus size={15} />
                  <span>Add Extra / Hotel Food</span>
                </button>
              </fieldset>
            </div>
          )}

          {!!items.length && (
            <div className="diet-card sticky">
              {!locked && !future && !past && (
                <>
                  <label className="check">
                    <input
                      disabled={busy}
                      type="checkbox"
                      checked={confirmed}
                      onChange={(e) => setConfirmed(e.target.checked)}
                    />
                    <span>
                      I reviewed today’s entries. Submit sends the report to my
                      coach and locks editing.
                    </span>
                  </label>
                  <div className="diet-actions-row">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void run(() => save(false))}
                    >
                      Save draft
                    </button>
                    <button
                      type="button"
                      className="primary"
                      disabled={
                        busy || !confirmed || entries.length !== items.length
                      }
                      onClick={() => void run(() => save(true))}
                    >
                      <Check size={15} />
                      <span>Submit today’s report</span>
                    </button>
                  </div>
                </>
              )}
              {locked && (
                <div className="diet-actions-row">
                  <button
                    type="button"
                    disabled={busy}
                    className="primary"
                    onClick={() =>
                      void run(() =>
                        download(
                          "/my-report.xlsx?date=" + date,
                          "My-food-report-" + date + ".xlsx",
                        ),
                      )
                    }
                  >
                    <FileSpreadsheet size={16} />
                    <span>Download my Excel report</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
