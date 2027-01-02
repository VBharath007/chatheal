"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Info, Search, Utensils, X } from "lucide-react";
import { apiBase } from "@/lib/api";
import { convertToGrams } from "@/modules/nutrition/unitConverter";
import { searchFoods, searchJuices } from "@/services/firebase/foodService";
import { searchRecipes } from "@/services/firebase/recipeService";

export interface IndbSuggestOption {
  kind: "food" | "recipe" | "juice";
  id: string;
  code: string;
  name: string;
  category: string;
  referenceBasis?: "per 100g" | "per 100ml" | string;
  searchAliases?: string[];
  nutrientsPer100g: Record<string, number | null | undefined>;
  nutrientUnits?: Record<string, string>;
  servingSize?: { value?: number | null; unit?: string | null } | null;
  ingredients?: Array<{
    foodCode?: string;
    foodName?: string;
    ingredientNameOrg?: string;
    amount?: number | null;
    unit?: string | null;
    weightGrams?: number | null;
  }>;
  sourceLabel: string;
}

interface IndbFoodAutocompleteProps {
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  onSelectOption?: (option: IndbSuggestOption) => void;
  placeholder?: string;
  maxLength?: number;
  quantity?: number | null;
  unit?: string;
  demo?: boolean;
  disabled?: boolean;
  showNutritionPreview?: boolean;
}

const NUTRIENT_ROWS: Array<{
  key: string;
  label: string;
  defaultUnit: string;
}> = [
  { key: "energy_kcal", label: "Calories", defaultUnit: "kcal" },
  { key: "protein_g", label: "Protein", defaultUnit: "g" },
  { key: "carb_g", label: "Carbs", defaultUnit: "g" },
  { key: "fat_g", label: "Total Fat", defaultUnit: "g" },
  { key: "fibre_g", label: "Dietary Fiber", defaultUnit: "g" },
  { key: "freesugar_g", label: "Free Sugar", defaultUnit: "g" },
  { key: "calcium_mg", label: "Calcium", defaultUnit: "mg" },
  { key: "iron_mg", label: "Iron", defaultUnit: "mg" },
  { key: "sodium_mg", label: "Sodium", defaultUnit: "mg" },
  { key: "potassium_mg", label: "Potassium", defaultUnit: "mg" },
  { key: "magnesium_mg", label: "Magnesium", defaultUnit: "mg" },
  { key: "phosphorus_mg", label: "Phosphorus", defaultUnit: "mg" },
  { key: "zinc_mg", label: "Zinc", defaultUnit: "mg" },
  { key: "vitc_mg", label: "Vitamin C", defaultUnit: "mg" },
  { key: "folate_ug", label: "Folate", defaultUnit: "µg" },
];

function fmtVal(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return "N/A";
  const rounded = Math.round(Number(n) * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/\.?0+$/, "");
}

function mapApiOrStoreOption(
  item: Record<string, any>,
  kind: "food" | "recipe" | "juice",
): IndbSuggestOption {
  if (kind === "recipe") {
    const src = item.source?.primary
      ? `INDB Recipe (${item.recipeCode || item.id})`
      : "INDB Recipe";
    return {
      kind: "recipe",
      id: String(item.recipeId || item.id || item.recipeCode || ""),
      code: String(item.recipeCode || item.id || ""),
      name: String(item.recipeName || item.name || ""),
      category: "INDB Recipe",
      referenceBasis: "per 100g",
      nutrientsPer100g: item.nutritionPer100g || item.cookedNutritionPer100g || {},
      servingSize: item.servingSize || null,
      ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
      sourceLabel: src,
    };
  }
  const isJuice =
    kind === "juice" ||
    item.category === "Juices & Drinks" ||
    item.referenceBasis === "per 100ml" ||
    /^J\d+$/i.test(String(item.foodCode || ""));
  const srcFile =
    item.source?.file ||
    item.source?.dataset ||
    (isJuice ? "Indian Juice Dataset" : "INDB Food");
  return {
    kind: isJuice ? "juice" : "food",
    id: String(item.foodId || item.id || item.foodCode || ""),
    code: String(item.foodCode || item.id || ""),
    name: String(item.foodName || item.name || ""),
    category: String(item.category || (isJuice ? "Juices & Drinks" : "INDB Food")),
    referenceBasis: item.referenceBasis || (isJuice ? "per 100ml" : "per 100g"),
    searchAliases: Array.isArray(item.searchAliases) ? item.searchAliases : undefined,
    nutrientsPer100g: item.nutrients || {
      energy_kcal: item.calories ?? null,
      protein_g: item.protein ?? null,
      carb_g: item.carbs ?? null,
      fat_g: item.fat ?? null,
      fibre_g: item.fiber ?? null,
    },
    nutrientUnits: item.nutrientUnits || undefined,
    sourceLabel: isJuice
      ? `Tamil/Tanglish Juice (${item.foodCode || item.id || ""})`
      : `${srcFile} (${item.foodCode || item.id || ""})`,
  };
}

export default function IndbFoodAutocomplete({
  label,
  value,
  onChange,
  onSelectOption,
  placeholder,
  maxLength = 300,
  quantity,
  unit = "g",
  demo = false,
  disabled = false,
  showNutritionPreview = false,
}: IndbFoodAutocompleteProps) {
  const inputId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<IndbSuggestOption[]>([]);
  const [selected, setSelected] = useState<IndbSuggestOption | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  // Close dropdown on outside click
  useEffect(() => {
    const onDocDown = (ev: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, []);

  // Keep selected option in sync if user edits input text to something different
  useEffect(() => {
    if (
      selected &&
      value.trim().toLowerCase() !== selected.name.trim().toLowerCase() &&
      value.trim().toLowerCase() !== selected.code.trim().toLowerCase()
    ) {
      setShowDetails(false);
    }
  }, [value, selected]);

  // Search INDB recipes & foods when dropdown is open or user types
  useEffect(() => {
    if (!open || disabled) return;
    let cancelled = false;
    const queryText = value.trim();

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        let recipesList: IndbSuggestOption[] = [];
        let foodsList: IndbSuggestOption[] = [];
        let juicesList: IndbSuggestOption[] = [];

        const juicesPromise = searchJuices(queryText, 6, demo).then((items) =>
          items.map((x) => mapApiOrStoreOption(x as Record<string, any>, "juice")),
        );

        if (!demo) {
          try {
            const [rRes, fRes, jItems] = await Promise.all([
              fetch(
                `${apiBase()}/nutrition/recipes?q=${encodeURIComponent(queryText)}&limit=5`,
                { credentials: "include", signal: AbortSignal.timeout(6000) },
              ),
              fetch(
                `${apiBase()}/nutrition/foods?q=${encodeURIComponent(queryText)}&limit=6`,
                { credentials: "include", signal: AbortSignal.timeout(6000) },
              ),
              juicesPromise.catch(() => [] as IndbSuggestOption[]),
            ]);
            juicesList = jItems;
            if (rRes.ok) {
              const rJson = await rRes.json();
              if (Array.isArray(rJson?.items)) {
                recipesList = rJson.items.map((x: Record<string, any>) =>
                  mapApiOrStoreOption(x, "recipe"),
                );
              }
            }
            if (fRes.ok) {
              const fJson = await fRes.json();
              if (Array.isArray(fJson?.items)) {
                foodsList = fJson.items
                  .map((x: Record<string, any>) => mapApiOrStoreOption(x, "food"))
                  .filter((opt: IndbSuggestOption) => opt.kind !== "juice");
              }
            }
          } catch {
            // fall through to Firestore / local service fallback below
          }
        }

        if (!recipesList.length && !foodsList.length && !juicesList.length) {
          const [rFs, fFs, jFs] = await Promise.all([
            searchRecipes({ searchQuery: queryText, pageSize: 5 }).catch(() => ({
              items: [],
            })),
            searchFoods({ searchQuery: queryText, pageSize: 6 }).catch(() => ({
              items: [],
            })),
            juicesPromise.catch(() => [] as IndbSuggestOption[]),
          ]);
          recipesList = (rFs.items || []).map((x) =>
            mapApiOrStoreOption(x as Record<string, any>, "recipe"),
          );
          foodsList = (fFs.items || [])
            .map((x) => mapApiOrStoreOption(x as Record<string, any>, "food"))
            .filter((opt) => opt.kind !== "juice");
          juicesList = jFs;
        }

        if (!cancelled) {
          const seenKeys = new Set<string>();
          const combined = queryText
            ? [...juicesList, ...recipesList, ...foodsList]
            : [...recipesList.slice(0, 4), ...juicesList.slice(0, 4), ...foodsList.slice(0, 4)];
          const merged = combined
            .filter((opt) => {
              const key = `${opt.kind}-${opt.code}-${opt.name.toLowerCase()}`;
              if (seenKeys.has(key)) return false;
              seenKeys.add(key);
              return true;
            })
            .slice(0, 12);
          setOptions(merged);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 160);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, value, demo, disabled]);

  const activeDetailsItem = selected;

  const portionConversion = useMemo(() => {
    if (!activeDetailsItem || !quantity || quantity <= 0) return null;
    const conv = convertToGrams(quantity, unit || "g", {
      foodCode: activeDetailsItem.code,
      foodName: `${activeDetailsItem.name} (${value || activeDetailsItem.name})`,
    });
    return conv.valid && conv.grams != null ? conv : null;
  }, [activeDetailsItem, quantity, unit, value]);

  const scaleFactor = portionConversion?.grams
    ? portionConversion.grams / 100
    : null;

  return (
    <div className="diet-autocomplete-field" ref={rootRef}>
      <div className="diet-autocomplete-label-row">
        <label htmlFor={inputId} style={{ margin: 0 }}>
          {label}
        </label>
        {showNutritionPreview && activeDetailsItem && (
          <button
            type="button"
            className="diet-indb-id-pill"
            onClick={() => {
              setShowDetails((prev) => !prev);
              setOpen(false);
            }}
            title="Click to view full INDB nutrition & ingredients"
          >
            <Info size={12} />
            <span>ID: {activeDetailsItem.code}</span>
            {showDetails ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
        )}
      </div>

      <div className="diet-autocomplete-input-wrap">
        <input
          id={inputId}
          maxLength={maxLength}
          placeholder={placeholder}
          value={value}
          disabled={disabled}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(ev) => {
            onChange(ev.target.value);
            if (!open) setOpen(true);
          }}
        />

        {open && !disabled && (
          <div className="diet-autocomplete-menu" role="listbox">
            <div className="diet-autocomplete-menu-head">
              <Search size={12} />
              <span>
                {loading
                  ? "Searching foods & juices…"
                  : options.length
                    ? showNutritionPreview
                      ? `${options.length} INDB match${options.length > 1 ? "es" : ""} · Click an item to view details`
                      : `${options.length} match${options.length > 1 ? "es" : ""} · Click an item to select`
                    : value.trim()
                      ? `No exact match for "${value.trim()}" — you can still keep your typed name`
                      : "Start typing a food or juice name (e.g. idli, dosa, இளநீர்)"}
              </span>
              <button
                type="button"
                className="diet-autocomplete-close"
                aria-label="Close suggestions"
                onClick={() => setOpen(false)}
              >
                <X size={13} />
              </button>
            </div>

            {options.map((opt) => {
              const kcal = fmtVal(opt.nutrientsPer100g?.energy_kcal);
              const pro = fmtVal(opt.nutrientsPer100g?.protein_g);
              const carb = fmtVal(opt.nutrientsPer100g?.carb_g);
              const fat = fmtVal(opt.nutrientsPer100g?.fat_g);
              return (
                <button
                  key={`${opt.kind}-${opt.id}-${opt.code}`}
                  type="button"
                  className="diet-autocomplete-option"
                  onMouseDown={(ev) => {
                    // Prevent input blur before click finishes
                    ev.preventDefault();
                  }}
                  onClick={() => {
                    onChange(opt.name);
                    onSelectOption?.(opt);
                    setSelected(opt);
                    setShowDetails(showNutritionPreview);
                    setOpen(false);
                  }}
                >
                  <div className="diet-autocomplete-opt-top">
                    <span className="diet-autocomplete-opt-name">{opt.name}</span>
                    <span className="diet-autocomplete-opt-code">
                      {opt.kind === "recipe"
                        ? "Recipe"
                        : opt.kind === "juice"
                          ? "Juice"
                          : opt.category}
                    </span>
                  </div>
                  {opt.kind === "juice" && opt.searchAliases && opt.searchAliases.length > 0 && (
                    <div
                      style={{
                        fontSize: "11px",
                        color: "#0d7261",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {opt.searchAliases.slice(0, 4).join(" · ")}
                    </div>
                  )}
                  {showNutritionPreview && (
                    <div className="diet-autocomplete-opt-macros">
                      <span>
                        Per {opt.referenceBasis === "per 100ml" || opt.kind === "juice" ? "100ml" : "100g"}:{" "}
                        {kcal} kcal
                      </span>
                      <span>P: {pro}g</span>
                      <span>C: {carb}g</span>
                      <span>F: {fat}g</span>
                      {opt.kind === "juice" && (
                        <span>Fib: {fmtVal(opt.nutrientsPer100g?.fibre_g)}g</span>
                      )}
                      {opt.kind === "recipe" && opt.ingredients?.length ? (
                        <span>· {opt.ingredients.length} ingredients</span>
                      ) : null}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {showNutritionPreview && activeDetailsItem && showDetails && (
        <div className="diet-indb-detail-card">
          <div className="diet-indb-detail-head">
            <div>
              <strong>{activeDetailsItem.name}</strong>
              <div className="diet-indb-detail-sub">
                <span>Code: {activeDetailsItem.code}</span>
                <span>· {activeDetailsItem.sourceLabel}</span>
                {activeDetailsItem.servingSize?.value ? (
                  <span>
                    · 1 serving = {activeDetailsItem.servingSize.value}{" "}
                    {activeDetailsItem.servingSize.unit || ""}
                  </span>
                ) : null}
              </div>
            </div>
            <button
              type="button"
              className="diet-photo-toggle-btn"
              onClick={() => setShowDetails(false)}
            >
              Hide
            </button>
          </div>

          <div className="diet-indb-detail-section-title">
            <Utensils size={12} />
            <span>
              {activeDetailsItem.kind === "juice"
                ? "Approximate Drink Nutrients "
                : "Nutrients "}
              {scaleFactor != null && portionConversion?.grams != null
                ? `(Per ${activeDetailsItem.referenceBasis === "per 100ml" || activeDetailsItem.kind === "juice" ? "100ml" : "100g"} & Your ${quantity} ${unit} ≈ ${Math.round(portionConversion.grams * 10) / 10}${activeDetailsItem.kind === "juice" ? "ml" : "g"})`
                : activeDetailsItem.referenceBasis === "per 100ml" || activeDetailsItem.kind === "juice"
                  ? "(Per 100ml prepared drink)"
                  : "(Per 100g)"}
            </span>
          </div>

          <div className="diet-indb-nutrient-grid">
            {NUTRIENT_ROWS.map((row) => {
              const rawVal = activeDetailsItem.nutrientsPer100g?.[row.key];
              if (rawVal === null || rawVal === undefined || !Number.isFinite(Number(rawVal))) {
                return null;
              }
              const unitStr = activeDetailsItem.nutrientUnits?.[row.key] || row.defaultUnit;
              const basisLabel =
                activeDetailsItem.referenceBasis === "per 100ml" ||
                activeDetailsItem.kind === "juice"
                  ? "100ml"
                  : "100g";
              const scaledVal =
                scaleFactor != null ? Number(rawVal) * scaleFactor : null;
              return (
                <div key={row.key} className="diet-indb-nutrient-chip">
                  <span className="diet-indb-nutrient-name">{row.label}</span>
                  <span className="diet-indb-nutrient-val">
                    {scaledVal != null
                      ? `${fmtVal(scaledVal)} ${unitStr}`
                      : `${fmtVal(rawVal)} ${unitStr}`}
                  </span>
                  {scaledVal != null && (
                    <span className="diet-indb-nutrient-base">
                      {fmtVal(rawVal)} {unitStr} / {basisLabel}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {activeDetailsItem.ingredients && activeDetailsItem.ingredients.length > 0 && (
            <div className="diet-indb-ingredients-wrap">
              <div className="diet-indb-detail-section-title">
                <span>Ingredients Inside ({activeDetailsItem.ingredients.length})</span>
              </div>
              <div className="diet-indb-ingredients-list">
                {activeDetailsItem.ingredients.map((ing, idx) => (
                  <div key={`${ing.foodCode || idx}-${idx}`} className="diet-indb-ing-chip">
                    <span className="diet-indb-ing-name">
                      {ing.ingredientNameOrg || ing.foodName || "Ingredient"}
                    </span>
                    <span className="diet-indb-ing-meta">
                      {ing.foodCode ? `[${ing.foodCode}] ` : ""}
                      {ing.amount != null && ing.unit
                        ? `${ing.amount} ${ing.unit}`
                        : ""}
                      {ing.weightGrams != null &&
                      (!ing.unit || ing.unit.toLowerCase() !== "g")
                        ? ` (${Math.round(ing.weightGrams * 10) / 10}g)`
                        : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
