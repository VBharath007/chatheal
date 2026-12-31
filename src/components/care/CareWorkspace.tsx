"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  CalendarDays,
  Camera,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  Droplets,
  Flame,
  Moon,
  Plus,
  Download,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  Trash2,
  Activity,
  Check,
  Eye,
  FileSpreadsheet,
  Printer,
  X,
} from "lucide-react";
import { request, download, today, type Item } from "../diet/shared";
import IndbFoodAutocomplete from "../diet/IndbFoodAutocomplete";
import "./care.css";

export type DailySideFood = {
  food: string;
  quantity: number | null;
  unit: string;
};

export type DailyEntry = {
  id: string;
  status: "planned" | "changed" | "skipped";
  quantity: number | null;
  unit: string;
  note: string;
  replacement_food?: string;
  side_foods?: DailySideFood[];
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  fiber?: number | null;
  image?: string;
};

export type DailyExtra = {
  food: string;
  quantity: number;
  unit: string;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  fiber?: number | null;
  image?: string;
  note?: string;
};

export type DailyResolvedSummary = {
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
  }>;
};

export type DailyLogControl = {
  planId: string;
  planTitle: string;
  items: Item[];
  entries: DailyEntry[];
  extras: DailyExtra[];
  locked: boolean;
  future: boolean;
  past: boolean;
  busy: boolean;
  changed: boolean;
  confirmed: boolean;
  mealPreviews: Record<string, DailyResolvedSummary>;
  units: string[];
  demo: boolean;
  onTickPlanned: (item: Item) => void;
  onTickAllMeal: (items: Item[]) => void;
  onEditEntry: (id: string, patch: Partial<DailyEntry>) => void;
  onClearEntry: (id: string) => void;
  onUpdateExtra: (index: number, patch: Partial<DailyExtra>) => void;
  onAddExtra: () => void;
  onRemoveExtra: (index: number) => void;
  onSetConfirmed: (checked: boolean) => void;
  onSave: (submit: boolean) => void;
  onDownloadReport: () => void;
  onCompressPhoto: (file: File) => Promise<string>;
  onError: (msg: string) => void;
};

const nutrients = ["calories", "protein", "fat", "carbs", "fiber"] as const;
type Nutrient = (typeof nutrients)[number];
type Targets = Record<Nutrient | "calories_min" | "water", number | null>;
type Food = Record<Nutrient, number | null> & {
  id: string;
  food: string;
  portion: string;
  servings: number;
};
type Profile = {
  version: number;
  joined: string | null;
  report_due_date?: string | null;
  private_notes?: string;
  targets: Targets;
  fields: { id: string; label: string }[];
  tests: { id: string; category: string; tests: string; done: boolean }[];
};
type Chart = {
  version: number;
  rows: Food[];
  targets: Targets;
  note: string;
  published: boolean;
};
type Wellness = {
  version: number;
  water: number | null;
  sleep: string;
  wake: string;
  awakenings: number | null;
  fitness: string;
  minutes: number | null;
  custom: Record<string, string>;
};
type CareFile = {
  id: string;
  name: string;
  kind: string;
  shared: boolean;
  week: number | null;
  title: string;
  created_at: string;
};
type WeeklyPlan = {
  id: string;
  title: string;
  week: string;
  program_week?: number | null;
  category_name?: string;
  source_file_name?: string;
  items?: { id: string; day: number; meal: string; food: string; planned: string }[];
};
type Workspace = {
  profile: Profile;
  chart: Chart | null;
  wellness: Wellness;
  files: CareFile[];
  history: { date: string; published: boolean }[];
  plans: WeeklyPlan[];
  week_number: number | null;
};
const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const labels: Record<string, string> = {
  calories: "Energy (kcal)",
  calories_min: "Energy minimum (kcal)",
  protein: "Protein (g)",
  fat: "Fat (g)",
  carbs: "Carbs (g)",
  fiber: "Fibre (g)",
  water: "Water (L)",
};
const numberValue = (s: string) => (s === "" ? null : Number(s));
const format = (n: number | null | undefined) =>
  n == null ? "—" : Number(n.toFixed(2)).toLocaleString();
function addDaysStr(dateStr: string, days: number): string {
  const dt = new Date(dateStr + "T00:00:00Z");
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function mondayOf(dateStr: string): string {
  const dt = new Date(dateStr + "T00:00:00Z");
  const monOffset = (dt.getUTCDay() + 6) % 7;
  dt.setUTCDate(dt.getUTCDate() - monOffset);
  return dt.toISOString().slice(0, 10);
}

function weekAt(joined: string | null, date: string) {
  return !joined || date < joined
    ? null
    : Math.floor((Date.parse(date) - Date.parse(joined)) / 604800000) + 1;
}
function NumberField({
  label,
  value,
  onChange,
  max = 100000,
}: {
  label: string;
  value: number | null;
  onChange: (n: number | null) => void;
  max?: number;
}) {
  return (
    <label>
      {label}
      <input
        type="number"
        min="0"
        max={max}
        step="any"
        value={value ?? ""}
        placeholder="Not recorded"
        onChange={(e) => onChange(numberValue(e.target.value))}
      />
    </label>
  );
}
function Summary({ chart }: { chart: Chart }) {
  return (
    <div className="care-summary" aria-label="Daily nutrition summary">
      {nutrients.map((k) => {
        const actual =
          chart.rows.length && chart.rows.some((r) => r[k] != null)
            ? chart.rows.reduce((sum, r) => sum + (r[k] ?? 0) * r.servings, 0)
            : null;
        const target = chart.targets[k];
        const balance =
          actual == null || target == null ? null : target - actual;
        return (
          <article key={k}>
            <span>{labels[k]}</span>
            <strong>{format(actual)}</strong>
            <small>
              Target{" "}
              {k === "calories" && chart.targets.calories_min != null
                ? `${format(chart.targets.calories_min)}–`
                : ""}
              {format(target)}
            </small>
            <b className={balance != null && balance < 0 ? "care-over" : ""}>
              {balance == null
                ? "Balance not available"
                : `${format(Math.abs(balance))} ${balance < 0 ? "over target" : "remaining"}`}
            </b>
          </article>
        );
      })}
    </div>
  );
}

export default function CareWorkspace({
  admin = false,
  members = [],
  selectedDate,
  embedded = false,
  onDateChange,
  dailyLog,
}: {
  admin?: boolean;
  members?: { id: string; name: string }[];
  selectedDate?: string;
  embedded?: boolean;
  onDateChange?: (nextDate: string) => void;
  dailyLog?: DailyLogControl;
}) {
  const [client, setClient] = useState("");
  const [date, setDate] = useState(selectedDate || today());
  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({});
  const [showExtrasSection, setShowExtrasSection] = useState(false);
  const [data, setData] = useState<Workspace | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [chart, setChart] = useState<Chart | null>(null);
  const [wellness, setWellness] = useState<Wellness | null>(null);
  const [section, setSection] = useState("daily");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [dirtyParts, setDirtyParts] = useState({
    profile: false,
    chart: false,
    wellness: false,
  });
  const dirty = Object.values(dirtyParts).some(Boolean);
  const clearDirty = () =>
    setDirtyParts({ profile: false, chart: false, wellness: false });
  const [kind, setKind] = useState("reference");
  const [fileTitle, setFileTitle] = useState("");
  const [fileWeek, setFileWeek] = useState(1);
  const [share, setShare] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadKey, setUploadKey] = useState(0);
  const [weeklyPlanPreview, setWeeklyPlanPreview] = useState<{
    title: string;
    week: string;
    filename: string;
    rows: string[][];
    planId: string;
  } | null>(null);
  const [selectedPlanDay, setSelectedPlanDay] = useState(0);
  const [chartTicks, setChartTicks] = useState<Record<string, boolean>>({});

  function tickKey(planId: string, dIdx: number, mealName: string): string {
    return `${planId}::${dIdx}::${mealName.toLowerCase()}`;
  }

  function loadPlanTicks(planId: string) {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(`chatheal-chart-ticks-${planId}`);
      if (raw) setChartTicks(JSON.parse(raw));
      else setChartTicks({});
    } catch {
      setChartTicks({});
    }
  }

  function toggleMealTick(planId: string, dIdx: number, mealName: string) {
    const k = tickKey(planId, dIdx, mealName);
    setChartTicks((prev) => {
      const next = { ...prev, [k]: !prev[k] };
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            `chatheal-chart-ticks-${planId}`,
            JSON.stringify(next),
          );
        } catch {
          // ignore storage quota errors
        }
      }
      return next;
    });
  }

  function buildTransposedPlanRows(p: WeeklyPlan): string[][] {
    const items = Array.isArray(p.items) ? p.items : [];
    const meals = Array.from(new Set(items.map((i) => i.meal).filter(Boolean)));
    if (!meals.length) return [];
    const dayIndexes: number[] = [];
    for (let dIdx = 0; dIdx < 7; dIdx++) {
      if (items.some((i) => i.day === dIdx)) dayIndexes.push(dIdx);
    }
    const cols = dayIndexes.length ? dayIndexes : [0, 1, 2, 3, 4, 5, 6];
    const header = [
      "Meal / Routine",
      ...cols.map((dIdx) => {
        if (!p.week) return WEEK_DAYS[dIdx];
        const iso = addDaysStr(p.week, dIdx);
        const dt = new Date(iso + "T00:00:00Z");
        const dd = dt.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          timeZone: "UTC",
        });
        return `${WEEK_DAYS[dIdx]} (${dd})`;
      }),
    ];
    const rows: string[][] = [header];
    for (const meal of meals) {
      rows.push([
        meal,
        ...cols.map((dIdx) =>
          items
            .filter((i) => i.day === dIdx && i.meal === meal)
            .map((i) => (i.planned ? `${i.food} (${i.planned})` : i.food))
            .join("\n"),
        ),
      ]);
    }
    return rows;
  }

  async function openPlanChartModal(p: WeeklyPlan) {
    loadPlanTicks(p.id);
    const filename = String(p.source_file_name || `${p.title}.xlsx`).replace(
      /(\.xlsx)+$/i,
      ".xlsx",
    );
    const localRows = buildTransposedPlanRows(p);
    if (localRows.length) {
      setWeeklyPlanPreview({
        title: p.title,
        week: p.week,
        filename,
        rows: localRows,
        planId: p.id,
      });
      return;
    }
    try {
      const prev = await request(`/plans/${encodeURIComponent(p.id)}/source-preview`);
      const rawRows: string[][] = Array.isArray(prev.rows) ? prev.rows : [];
      // Transpose backend Day-row preview into Days-across-top rows if needed
      let displayRows = rawRows;
      if (rawRows.length > 1 && String(rawRows[0]?.[0] || "").toLowerCase() === "day") {
        const meals = rawRows[0].slice(1);
        const header = ["Meal / Routine", ...rawRows.slice(1).map((r) => r[0])];
        displayRows = [
          header,
          ...meals.map((m, mIdx) => [
            m,
            ...rawRows.slice(1).map((r) => r[mIdx + 1] || ""),
          ]),
        ];
      }
      setWeeklyPlanPreview({
        title: p.title,
        week: p.week,
        filename: prev.filename || filename,
        rows: displayRows,
        planId: p.id,
      });
    } catch {
      setError("Could not load weekly diet chart preview.");
    }
  }

  function printWeeklyChart(preview: NonNullable<typeof weeklyPlanPreview>) {
    if (typeof window === "undefined" || !preview.rows.length) return;
    const win = window.open("", "_blank", "width=1180,height=800");
    if (!win) {
      window.print();
      return;
    }
    const headers = preview.rows[0] || [];
    const esc = (s: string) =>
      String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    const bodyHtml = preview.rows
      .slice(1)
      .map(
        (row) => `
          <tr>
            <th class="meal-col">${esc(row[0])}</th>
            ${headers
              .slice(1)
              .map((_, cIdx) => {
                const text = String(row[cIdx + 1] || "").trim();
                const done = !!chartTicks[tickKey(preview.planId, cIdx, row[0])];
                return `<td>
                  <div class="cell-food">${text ? esc(text).replace(/\n/g, "<br/>") : "—"}</div>
                  ${text ? `<div class="cell-tick">${done ? "☑ Completed" : "☐ Done"}</div>` : ""}
                </td>`;
              })
              .join("")}
          </tr>`,
      )
      .join("");
    win.document.write(`<!doctype html><html><head><title>${esc(preview.title)}</title>
      <style>
        @page { size: A4 landscape; margin: 10mm; }
        body { font-family: system-ui, -apple-system, Segoe UI, sans-serif; color: #0f2b25; margin: 0; }
        .head { background: #0f4c3a; color: #fff; padding: 12px 16px; border-radius: 10px 10px 0 0; }
        .head h1 { margin: 0; font-size: 17px; }
        .head p { margin: 4px 0 0; font-size: 12px; opacity: .9; }
        table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 11px; }
        thead th { background: #0d7261; color: #fff; padding: 8px; border: 1px solid #cbd5e1; text-align: center; }
        thead th:first-child { text-align: left; width: 120px; }
        .meal-col { background: #f0fdf9; color: #0f4c3a; text-align: left; padding: 8px; border: 1px solid #cbd5e1; text-transform: uppercase; font-size: 10.5px; vertical-align: middle; }
        td { border: 1px solid #cbd5e1; padding: 7px 8px; vertical-align: top; }
        .cell-food { margin-bottom: 6px; line-height: 1.38; }
        .cell-tick { display: inline-block; padding: 2px 7px; border-radius: 6px; background: #f7fbf9; border: 1px solid #99d5c4; color: #0d7261; font-weight: 700; font-size: 10.5px; }
      </style></head><body>
      <div class="head">
        <h1>ChatHeal · ${esc(preview.title)} (Week starting ${esc(preview.week)})</h1>
        <p>Print & stick this weekly chart — tick ☐ Done as you finish each meal every day.</p>
      </div>
      <table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${bodyHtml}</tbody></table>
      <script>window.onload = () => { window.print(); };</script></body></html>`);
    win.document.close();
  }
  const query = `?date=${encodeURIComponent(date)}${admin ? `&user_id=${encodeURIComponent(client)}` : ""}`;

  useEffect(() => {
    if (selectedDate) setDate(selectedDate);
  }, [selectedDate]);
  useEffect(() => {
    const activeDay = (new Date(date + "T00:00:00Z").getUTCDay() + 6) % 7;
    setSelectedPlanDay(activeDay);
  }, [date]);

  useEffect(() => {
    const active = data?.plans?.find((pl) => {
      if (!pl.week) return false;
      const plStart = mondayOf(pl.week);
      return plStart <= date && addDaysStr(plStart, 6) >= date;
    });
    if (active?.id) loadPlanTicks(active.id);
  }, [data?.plans, date]);
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [dirty]);
  function hydrate(d: Workspace) {
    setData(d);
    setProfile(d.profile);
    setWellness(d.wellness);
    setChart(
      d.chart || {
        version: 0,
        rows: [],
        targets: { ...d.profile.targets },
        note: "",
        published: false,
      },
    );
    setFileWeek(d.week_number || 1);
    clearDirty();
  }
  useEffect(() => {
    if (admin && !client) return;
    let active = true;
    setBusy(true);
    setData(null);
    setError("");
    setMessage("");
    request("/care/workspace" + query)
      .then((d) => {
        if (active) hydrate(d);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    const onDietUpdated = () => {
      void request("/care/workspace" + query)
        .then((d) => {
          if (active) hydrate(d);
        })
        .catch(() => {});
    };
    window.addEventListener("chatheal-diet-updated", onDietUpdated);
    const onFocusRefresh = () => {
      if (!dirty && !busy && (!admin || client)) {
        void request("/care/workspace" + query)
          .then((d) => {
            if (active) hydrate(d);
          })
          .catch(() => {});
      }
    };
    window.addEventListener("focus", onFocusRefresh);
    return () => {
      active = false;
      window.removeEventListener("chatheal-diet-updated", onDietUpdated);
      window.removeEventListener("focus", onFocusRefresh);
    };
  }, [query, admin, client]);
  async function run(action: () => Promise<void>, text: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(text);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const reload = async () => hydrate(await request("/care/workspace" + query));
  const changeContext = (fn: () => void) => {
    if (
      !dirty ||
      window.confirm("You have unsaved changes. Leave without saving?")
    ) {
      clearDirty();
      fn();
    }
  };
  const updateProfile = (patch: Partial<Profile>) => {
    if (profile) {
      setProfile({ ...profile, ...patch });
      setDirtyParts((p) => ({ ...p, profile: true }));
    }
  };
  const updateChart = (patch: Partial<Chart>) => {
    if (chart) {
      setChart({ ...chart, ...patch });
      setDirtyParts((p) => ({ ...p, chart: true }));
    }
  };
  const updateWellness = (patch: Partial<Wellness>) => {
    if (wellness) {
      setWellness({ ...wellness, ...patch });
      setDirtyParts((p) => ({ ...p, wellness: true }));
    }
  };
  const editFood = (id: string, patch: Partial<Food>) =>
    updateChart({
      rows: chart!.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  async function saveChart(publish: boolean) {
    // A single action saves coach setup, check-in and chart so work in another panel is not lost.
    if (!profile || !chart || !wellness) return;
    if (dirtyParts.wellness && date > today())
      throw new Error(
        "Future check-ins cannot be saved. Reload or choose today’s date.",
      );
    if (dirtyParts.profile) await saveProfile();
    if (dirtyParts.wellness) {
      await request("/care/wellness" + query, "PUT", {
        ...wellness,
        custom: Object.fromEntries(
          Object.entries(wellness.custom).filter(([k]) =>
            profile.fields.some((f) => f.id === k),
          ),
        ),
      });
      setWellness((w) => (w ? { ...w, version: w.version + 1 } : w));
      setDirtyParts((p) => ({ ...p, wellness: false }));
    }
    await request("/care/chart" + query, "PUT", { ...chart, publish });
    await reload();
  }
  async function saveProfile() {
    await request("/care/profile" + query, "PUT", {
      ...profile,
      private_notes: profile?.private_notes || "",
    });
    setProfile((p) => (p ? { ...p, version: p.version + 1 } : p));
    setDirtyParts((p) => ({ ...p, profile: false }));
  }
  async function upload() {
    if (!file) throw new Error("Choose a document first.");
    if (file.size > 4 * 1024 * 1024)
      throw new Error("Choose a file of 4 MB or less.");
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1]);
      reader.onerror = () => reject(new Error("Could not read document"));
      reader.readAsDataURL(file);
    });
    await request("/care/files" + query, "POST", {
      name: file.name,
      base64,
      title: fileTitle.trim() || file.name,
      kind: admin ? kind : "lab",
      shared: admin && kind === "weekly" && share,
      week: kind === "weekly" && admin ? fileWeek : null,
    });
    // Refresh only the file list: keep unsaved chart and profile work intact.
    const next: Workspace = await request("/care/workspace" + query);
    setData((d) => (d ? { ...d, files: next.files } : d));
    setFile(null);
    setFileTitle("");
    setShare(false);
    setUploadKey((k) => k + 1);
  }
  return (
    <section
      className={`care-workspace${embedded ? " care-embedded" : ""}`}
      aria-label={admin ? "Client care workspace" : "My daily care"}
    >
      {!embedded && (
        <header className="care-heading">
          <div>
            <span className="care-eyebrow">
              <ShieldCheck size={14} />{" "}
              {admin ? "PERSONAL CARE WORKSPACE" : "YOUR CARE COMPANION"}
            </span>
            <h3>
              {admin
                ? "One client. Everything together."
                : "Small habits. Meaningful progress."}
            </h3>
            <p>
              {admin
                ? "Daily charts, check-ins and reference documents in one place."
                : "Your coach’s daily chart, personal check-in and weekly documents."}
            </p>
          </div>
          {data?.week_number && (
            <span className="care-week">
              W{data.week_number}
              <small>since joining</small>
            </span>
          )}
        </header>
      )}
      <div className="care-toolbar">
        {embedded && data?.week_number && (
          <span className="care-badge">Week {data.week_number} since joining</span>
        )}
        {admin && (
          <label>
            Client
            <select
              value={client}
              disabled={busy}
              onChange={(e) =>
                changeContext(() => {
                  setClient(e.target.value);
                  setFile(null);
                  setFileTitle("");
                  setShare(false);
                  setUploadKey((k) => k + 1);
                })
              }
            >
              <option value="">Choose a client</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {!selectedDate && (
          <label>
            Record date · India time
            <input
              type="date"
              value={date}
              disabled={busy}
              onChange={(e) => {
                if (e.target.value)
                  changeContext(() => setDate(e.target.value));
              }}
            />
          </label>
        )}
        {(!embedded || dirty) && (
          <span className="care-muted">
            {selectedDate || date}
            {dirty ? " · Unsaved changes" : ""}
          </span>
        )}
        {data && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              changeContext(() => {
                void run(reload, "Saved data reloaded.");
              })
            }
          >
            Reload saved data
          </button>
        )}
      </div>
      {error && (
        <div className="care-alert" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="care-success" role="status">
          {message}
        </div>
      )}
      {busy && <p role="status">Working…</p>}
      {admin && !client ? (
        <div className="care-empty">
          <ClipboardList size={28} />
          <h4>Choose a client to begin</h4>
          <p>
            Prepare their chart, review daily habits or organise their
            documents.
          </p>
        </div>
      ) : (
        data &&
        profile &&
        chart &&
        wellness && (
          <>
            <nav className="care-tabs" aria-label="Care sections">
              {[
                ["daily", "Daily chart", CalendarDays],
                ["wellness", "Daily check-in", Droplets],
                ["documents", "Documents & weeks", FileText],
                [
                  "setup",
                  admin ? "Client setup" : "Test checklist",
                  ShieldCheck,
                ],
              ].map(([key, title, Icon]) => {
                const I = Icon as typeof CalendarDays;
                return (
                  <button
                    key={String(key)}
                    disabled={busy}
                    type="button"
                    aria-pressed={section === key}
                    onClick={() => setSection(String(key))}
                  >
                    <I size={16} />
                    {String(title)}
                  </button>
                );
              })}
            </nav>
            <fieldset disabled={busy} className="care-body">
              {section === "daily" && (
                <>
                  {(!dailyLog || admin || data.chart) && (
                    <>
                      <div className="care-section-head">
                        <div>
                          <h4>
                            {admin ? "Daily nutrition chart" : "From your coach"}
                          </h4>
                          <p>
                            {admin
                              ? "Enter nutrition for one listed portion; servings multiply those values."
                              : "Totals reflect the foods and servings entered by your coach."}
                          </p>
                        </div>
                        <span className="care-badge">
                          {data.chart?.published
                            ? "Published"
                            : admin
                              ? "Coach draft"
                              : "Not published yet"}
                        </span>
                      </div>
                      {admin || data.chart ? (
                        <>
                          <Summary chart={chart} />
                          <p className="care-muted">
                            Missing values stay blank. Balance uses the calorie
                            range’s upper value. This chart is separate from your
                            meal checklist.
                          </p>
                      {admin ? (
                        <>
                          <div className="care-actions">
                            <button
                              type="button"
                              onClick={() =>
                                updateChart({
                                  rows: [
                                    ...chart.rows,
                                    {
                                      id: crypto.randomUUID(),
                                      food: "",
                                      portion: "",
                                      servings: 1,
                                      calories: null,
                                      protein: null,
                                      fat: null,
                                      carbs: null,
                                      fiber: null,
                                    },
                                  ],
                                })
                              }
                            >
                              <Plus size={16} /> Add food
                            </button>
                            <button
                              type="button"
                              disabled={
                                !data.history.some((h) => h.date < date)
                              }
                              onClick={() =>
                                void run(async () => {
                                  const prior = data.history.find(
                                    (h) => h.date < date,
                                  );
                                  if (!prior) return;
                                  const previous: Workspace = await request(
                                    `/care/workspace?date=${prior.date}&user_id=${encodeURIComponent(client)}`,
                                  );
                                  if (previous.chart)
                                    updateChart({
                                      rows: previous.chart.rows.map((r) => ({
                                        ...r,
                                        id: crypto.randomUUID(),
                                      })),
                                      targets: { ...previous.chart.targets },
                                      note: previous.chart.note,
                                    });
                                }, "Previous chart copied. Review portions and values, then save.")
                              }
                            >
                              Copy previous chart
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  (chart.rows || []).length &&
                                  !window.confirm(
                                    "Replace this chart’s food rows with the submitted meal report?",
                                  )
                                )
                                  return;
                                void run(async () => {
                                  const result = await request(
                                    "/care/report-rows" + query,
                                  );
                                  updateChart({
                                    rows: Array.isArray(result?.rows)
                                      ? result.rows
                                      : [],
                                  });
                                }, "Submitted meals copied. Fill missing nutrition, review and save.");
                              }}
                            >
                              Use submitted meal report
                            </button>
                          </div>
                          <div className="care-foods">
                            {(chart.rows || []).map((r, index) => (
                              <article className="care-food" key={r.id}>
                                <div className="care-food-top">
                                  <span className="care-badge">
                                    Food {index + 1}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Remove food ${index + 1}`}
                                    onClick={() =>
                                      updateChart({
                                        rows: chart.rows.filter(
                                          (x) => x.id !== r.id,
                                        ),
                                      })
                                    }
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                                <div className="care-grid">
                                  <label>
                                    Food name
                                    <input
                                      value={r.food}
                                      maxLength={300}
                                      placeholder="e.g. Curd with chia seeds"
                                      onChange={(e) =>
                                        editFood(r.id, { food: e.target.value })
                                      }
                                    />
                                  </label>
                                  <label>
                                    One portion
                                    <input
                                      value={r.portion}
                                      maxLength={300}
                                      placeholder="e.g. 150 g / 100 ml / 1 egg"
                                      onChange={(e) =>
                                        editFood(r.id, {
                                          portion: e.target.value,
                                        })
                                      }
                                    />
                                  </label>
                                  <label>
                                    Servings eaten
                                    <input
                                      type="number"
                                      min="0.01"
                                      max="1000"
                                      step="any"
                                      value={r.servings}
                                      onChange={(e) =>
                                        editFood(r.id, {
                                          servings: Number(e.target.value),
                                        })
                                      }
                                    />
                                  </label>
                                </div>
                                <div className="care-nutrients">
                                  {nutrients.map((k) => (
                                    <NumberField
                                      key={k}
                                      label={labels[k]}
                                      value={r[k]}
                                      onChange={(n) =>
                                        editFood(r.id, { [k]: n })
                                      }
                                    />
                                  ))}
                                </div>
                              </article>
                            ))}
                          </div>
                          {!chart.rows.length && (
                            <div className="care-empty">
                              Add the first food or copy a previous chart to
                              save time.
                            </div>
                          )}
                          <details className="care-details">
                            <summary>Targets for this date</summary>
                            <p>
                              These targets stay with this chart. Use client
                              setup for defaults.
                            </p>
                            <div className="care-grid">
                              {["calories_min", ...nutrients, "water"].map(
                                (k) => (
                                  <NumberField
                                    key={k}
                                    label={
                                      k === "calories"
                                        ? "Energy maximum (kcal)"
                                        : labels[k]
                                    }
                                    value={chart.targets[k as keyof Targets]}
                                    onChange={(n) =>
                                      updateChart({
                                        targets: { ...chart.targets, [k]: n },
                                      })
                                    }
                                  />
                                ),
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateChart({ targets: { ...profile.targets } })
                              }
                            >
                              Use client’s default targets
                            </button>
                          </details>
                          <label>
                            Note for the client
                            <textarea
                              value={chart.note}
                              maxLength={4000}
                              onChange={(e) =>
                                updateChart({ note: e.target.value })
                              }
                              placeholder="e.g. Dinner skipped; discussed with client."
                            />
                          </label>
                          <div className="care-actions">
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  data.chart?.published &&
                                  !window.confirm(
                                    "Move this published chart to a private draft? It will be hidden from the client until you publish again.",
                                  )
                                )
                                  return;
                                void run(
                                  () => saveChart(false),
                                  "Draft saved. Only the coach can see it.",
                                );
                              }}
                            >
                              <Save size={16} />{" "}
                              {data.chart?.published
                                ? "Move to draft"
                                : "Save draft"}
                            </button>
                            <button
                              className="care-primary"
                              type="button"
                              onClick={() =>
                                void run(
                                  () => saveChart(true),
                                  "Chart published to this client’s portal.",
                                )
                              }
                            >
                              <Send size={16} />
                              {data.chart?.published
                                ? "Update published chart"
                                : "Publish to client"}
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div
                            className="care-table-scroll"
                            tabIndex={0}
                            aria-label="Daily chart table"
                          >
                            <table>
                              <thead>
                                <tr>
                                  <th>Food / portion</th>
                                  <th>Servings</th>
                                  {nutrients.map((k) => (
                                    <th key={k}>{labels[k]}</th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {chart.rows.map((r) => (
                                  <tr key={r.id}>
                                    <td>
                                      <strong>{r.food}</strong>
                                      <small>{r.portion}</small>
                                    </td>
                                    <td>{r.servings}</td>
                                    {nutrients.map((k) => (
                                      <td key={k}>
                                        {format(
                                          r[k] == null
                                            ? null
                                            : r[k]! * r.servings,
                                        )}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                          {chart.note && (
                            <div className="care-note">
                              <strong>Coach’s note</strong>
                              <p>{chart.note}</p>
                            </div>
                          )}
                        </>
                      )}
                      {data.chart && (
                        <button
                          type="button"
                          disabled={dirty}
                          onClick={() =>
                            void run(
                              () =>
                                download(
                                  "/care/chart.xlsx" + query,
                                  `ChatHeal-chart-${date}.xlsx`,
                                ),
                              "Daily chart downloaded.",
                            )
                          }
                        >
                          <Download size={16} /> Download saved chart
                        </button>
                      )}
                    </>
                  ) : (
                    <div className="care-empty">
                      <CalendarDays size={28} />
                      <p>
                        Your coach has not published a chart for this date. You
                        can still record your daily check-in.
                      </p>
                    </div>
                  )}
                    </>
                  )}
                  {!!data.history.length && (
                    <details className="care-details">
                      <summary>Recent charts</summary>
                      <div className="care-history">
                        {data.history.map((h) => (
                          <button
                            type="button"
                            key={h.date}
                            onClick={() => changeContext(() => setDate(h.date))}
                          >
                            {h.date} {admin && !h.published ? "· Draft" : ""}
                          </button>
                        ))}
                      </div>
                    </details>
                  )}

                  {(() => {
                    const viewMonday = mondayOf(date);
                    const viewSunday = addDaysStr(viewMonday, 6);
                    const prevMonday = addDaysStr(viewMonday, -7);
                    const nextMonday = addDaysStr(viewMonday, 7);
                    const goToWeek = (targetMonday: string) => {
                      if (onDateChange) onDateChange(targetMonday);
                      else changeContext(() => setDate(targetMonday));
                    };

                    const sortedPlans = [...(data.plans || [])].sort((a, b) =>
                      String(a.week || "").localeCompare(String(b.week || "")),
                    );
                    const earliestPlanWeek = sortedPlans[0]?.week
                      ? mondayOf(sortedPlans[0].week)
                      : null;

                    const activePlan =
                      data.plans.find((pl) => {
                        if (!pl.week) return false;
                        const plStart = mondayOf(pl.week);
                        const plEnd = addDaysStr(plStart, 6);
                        return plStart <= date && plEnd >= date;
                      }) || null;

                    const dynamicWeekNumber =
                      activePlan?.program_week ??
                      weekAt(profile.joined, viewMonday) ??
                      (earliestPlanWeek
                        ? Math.max(
                            1,
                            Math.round(
                              (Date.parse(viewMonday) -
                                Date.parse(earliestPlanWeek)) /
                                604800000,
                            ) + 1,
                          )
                        : null);

                    const activeItems = Array.isArray(activePlan?.items)
                      ? activePlan.items
                      : [];
                    const dayItems = activeItems.filter(
                      (it) => it.day === selectedPlanDay,
                    );
                    const mealsForDay = Array.from(
                      new Set(dayItems.map((it) => it.meal)),
                    );
                    const dlName = (p: WeeklyPlan) =>
                      String(p.source_file_name || `${p.title}.xlsx`).replace(
                        /(\.xlsx)+$/i,
                        ".xlsx",
                      );

                    return (
                      <div
                        style={{
                          marginTop: "20px",
                          padding: "18px",
                          borderRadius: "16px",
                          border: "1px solid #cce7dc",
                          background:
                            "linear-gradient(135deg, #f3fbf8 0%, #ffffff 100%)",
                          display: "grid",
                          gap: "14px",
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "12px",
                            flexWrap: "wrap",
                          }}
                        >
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                              <FileSpreadsheet
                                size={18}
                                style={{ color: "#0d7261" }}
                              />
                              <strong
                                style={{ fontSize: "15.5px", color: "#0f2a24" }}
                              >
                                Weekly Diet Chart (From Your Coach)
                              </strong>
                              {dailyLog && activeItems.length > 0 && (
                                <span
                                  className="care-badge"
                                  style={{
                                    background: dailyLog.locked ? "#dcfce7" : "#ecfdf5",
                                    color: "#065f46",
                                  }}
                                >
                                  {dailyLog.locked
                                    ? "Submitted ✓"
                                    : dailyLog.future
                                      ? "Future preview"
                                      : `${dailyLog.entries.length} / ${dailyLog.items.length || dayItems.length} logged`}
                                </span>
                              )}
                            </div>
                            <p
                              className="care-muted"
                              style={{ margin: "4px 0 0" }}
                            >
                              {dynamicWeekNumber ? `Week ${dynamicWeekNumber} · ` : ""}
                              {activePlan
                                ? `${activePlan.title} (Week starting ${activePlan.week})`
                                : `${viewMonday} to ${viewSunday}`}
                            </p>
                            {dailyLog?.locked && (
                              <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#047857", fontWeight: 600 }}>
                                Submitted reports are locked so your coach’s report stays consistent.
                              </p>
                            )}
                            {dailyLog?.past && !dailyLog?.locked && (
                              <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#b45309", fontWeight: 600 }}>
                                Past day — view only. You can tick & edit today&apos;s meals only.
                              </p>
                            )}
                            {dailyLog?.future && (
                              <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#64748b", fontWeight: 600 }}>
                                Future day — preview only. Recording unlocks on {date}.
                              </p>
                            )}
                          </div>
                          <div className="care-plan-header-actions">
                            <div className="care-week-nav-desktop">
                              <button
                                type="button"
                                className="care-week-arrow-btn"
                                aria-label="Previous week"
                                title="Previous week"
                                onClick={() => goToWeek(prevMonday)}
                              >
                                <ChevronLeft size={18} strokeWidth={2.4} />
                              </button>
                              <button
                                type="button"
                                className="care-week-arrow-btn"
                                aria-label="Next week"
                                title="Next week"
                                onClick={() => goToWeek(nextMonday)}
                              >
                                <ChevronRight size={18} strokeWidth={2.4} />
                              </button>
                            </div>

                            {activePlan && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void openPlanChartModal(activePlan)}
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    padding: "8px 14px",
                                    borderRadius: "10px",
                                    background: "#0d7261",
                                    border: "none",
                                    color: "#ffffff",
                                    fontWeight: 700,
                                    fontSize: "12.5px",
                                    cursor: "pointer",
                                  }}
                                >
                                  <Eye size={14} />
                                  <span>View Full Week Chart</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void run(
                                      () =>
                                        download(
                                          `/plans/${encodeURIComponent(activePlan.id)}/source.xlsx`,
                                          dlName(activePlan),
                                        ),
                                      "Downloaded weekly diet Excel.",
                                    )
                                  }
                                  style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    padding: "8px 14px",
                                    borderRadius: "10px",
                                    background: "#ecfdf5",
                                    border: "1px solid #a7f3d0",
                                    color: "#065f46",
                                    fontWeight: 700,
                                    fontSize: "12.5px",
                                    cursor: "pointer",
                                  }}
                                >
                                  <Download size={14} />
                                  <span>Download Excel</span>
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="care-week-nav-mobile">
                          <button
                            type="button"
                            className="care-week-mobile-btn"
                            onClick={() => goToWeek(prevMonday)}
                          >
                            <ChevronLeft size={15} />
                            <span>Before Week</span>
                          </button>
                          <button
                            type="button"
                            className="care-week-mobile-btn"
                            onClick={() => goToWeek(nextMonday)}
                          >
                            <span>Next Week</span>
                            <ChevronRight size={15} />
                          </button>
                        </div>

                        {!activePlan ? (
                          <div className="care-plan-pending">
                            <div>
                              <strong>
                                {dynamicWeekNumber
                                  ? `Week ${dynamicWeekNumber}`
                                  : `Week starting ${viewMonday}`}{" "}
                                diet plan has not been updated by your coach yet.
                              </strong>
                              <p className="care-muted" style={{ margin: "4px 0 0" }}>
                                As soon as your coach updates and publishes{" "}
                                {dynamicWeekNumber
                                  ? `Week ${dynamicWeekNumber}`
                                  : "this week"}
                                , it will appear here automatically.
                              </p>
                            </div>
                            <button
                              type="button"
                              className="care-week-refresh-btn"
                              disabled={busy}
                              onClick={() =>
                                changeContext(() => {
                                  void run(reload, "Checked for updated weekly diet plan.");
                                })
                              }
                            >
                              <RefreshCw size={14} />
                              <span>Check for update</span>
                            </button>
                          </div>
                        ) : (
                          activeItems.length > 0 && (
                          <>
                            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                              {WEEK_DAYS.map((dName, dIdx) => {
                                const isSel = selectedPlanDay === dIdx;
                                const isoD = addDaysStr(viewMonday, dIdx);
                                const isTodayD = isoD === today();
                                return (
                                  <button
                                    key={dName}
                                    type="button"
                                    onClick={() => {
                                      setSelectedPlanDay(dIdx);
                                      if (onDateChange) goToWeek(isoD);
                                    }}
                                    style={{
                                      padding: "6px 12px",
                                      borderRadius: "999px",
                                      border: isSel
                                        ? "1px solid #0d7261"
                                        : isTodayD
                                          ? "1px solid #6ee7b7"
                                          : "1px solid #cbd5e1",
                                      background: isSel
                                        ? "#0d7261"
                                        : isTodayD
                                          ? "#ecfdf5"
                                          : "#ffffff",
                                      color: isSel ? "#ffffff" : "#334155",
                                      fontSize: "12px",
                                      fontWeight: 700,
                                      cursor: "pointer",
                                    }}
                                  >
                                    {dName.slice(0, 3)}
                                    {isTodayD ? " • Today" : ""}
                                  </button>
                                );
                              })}
                            </div>

                            {mealsForDay.length > 0 ? (
                              <div
                                style={{
                                  display: "grid",
                                  gridTemplateColumns: dailyLog
                                    ? "repeat(auto-fill, minmax(290px, 1fr))"
                                    : "repeat(auto-fill, minmax(220px, 1fr))",
                                  gap: "12px",
                                }}
                              >
                                {mealsForDay.map((mealName) => {
                                  const mealFoods = dayItems.filter((x) => x.meal === mealName);
                                  const readOnly = Boolean(
                                    dailyLog &&
                                      (dailyLog.locked ||
                                        dailyLog.past ||
                                        dailyLog.future ||
                                        dailyLog.busy),
                                  );
                                  const allMealPlanned = Boolean(
                                    dailyLog &&
                                      mealFoods.length > 0 &&
                                      mealFoods.every(
                                        (mf) =>
                                          dailyLog.entries.find((e) => e.id === mf.id)
                                            ?.status === "planned",
                                      ),
                                  );
                                  const mealRecordedCount = dailyLog
                                    ? mealFoods.filter((mf) =>
                                        dailyLog.entries.some((e) => e.id === mf.id),
                                      ).length
                                    : 0;
                                  const done = dailyLog
                                    ? mealFoods.length > 0 &&
                                      mealRecordedCount === mealFoods.length
                                    : activePlan
                                      ? !!chartTicks[tickKey(activePlan.id, selectedPlanDay, mealName)]
                                      : false;

                                  return (
                                    <div
                                      key={mealName}
                                      style={{
                                        padding: "14px",
                                        borderRadius: "14px",
                                        background: done ? "#f0fdf4" : "#ffffff",
                                        border: done ? "1px solid #86efac" : "1px solid #d9ece4",
                                        display: "grid",
                                        gap: "10px",
                                        alignContent: "start",
                                      }}
                                    >
                                      <div
                                        style={{
                                          display: "flex",
                                          alignItems: "center",
                                          justifyContent: "space-between",
                                          gap: "8px",
                                        }}
                                      >
                                        <strong
                                          style={{
                                            fontSize: "12px",
                                            textTransform: "uppercase",
                                            letterSpacing: "0.04em",
                                            color: "#0d7261",
                                          }}
                                        >
                                          {mealName}
                                        </strong>
                                        {dailyLog ? (
                                          !readOnly && mealFoods.length > 1 ? (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                dailyLog.onTickAllMeal(
                                                  mealFoods.map((mf) => ({
                                                    ...mf,
                                                    day: selectedPlanDay,
                                                    source: "",
                                                  })),
                                                )
                                              }
                                              style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: "4px",
                                                padding: "3px 9px",
                                                borderRadius: "999px",
                                                border: allMealPlanned
                                                  ? "1px solid #16a34a"
                                                  : "1px solid #99d5c4",
                                                background: allMealPlanned ? "#16a34a" : "#f7fbf9",
                                                color: allMealPlanned ? "#ffffff" : "#0d7261",
                                                fontSize: "11px",
                                                fontWeight: 700,
                                                cursor: "pointer",
                                              }}
                                            >
                                              {allMealPlanned ? <Check size={12} /> : <span>☐</span>}
                                              <span>{allMealPlanned ? "All Ticked" : "Tick All"}</span>
                                            </button>
                                          ) : null
                                        ) : (
                                          activePlan && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                toggleMealTick(
                                                  activePlan.id,
                                                  selectedPlanDay,
                                                  mealName,
                                                )
                                              }
                                              style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: "4px",
                                                padding: "3px 9px",
                                                borderRadius: "999px",
                                                border: done
                                                  ? "1px solid #16a34a"
                                                  : "1px solid #99d5c4",
                                                background: done ? "#16a34a" : "#f7fbf9",
                                                color: done ? "#ffffff" : "#0d7261",
                                                fontSize: "11px",
                                                fontWeight: 700,
                                                cursor: "pointer",
                                              }}
                                            >
                                              {done ? <Check size={12} /> : <span>☐</span>}
                                              <span>{done ? "Done" : "Tick"}</span>
                                            </button>
                                          )
                                        )}
                                      </div>

                                      {!dailyLog ? (
                                        <ul
                                          style={{
                                            margin: 0,
                                            paddingLeft: "16px",
                                            fontSize: "13px",
                                            color: "#1e293b",
                                            lineHeight: 1.45,
                                          }}
                                        >
                                          {mealFoods.map((mf) => (
                                            <li key={mf.id}>
                                              {mf.food}
                                              {mf.planned ? ` (${mf.planned})` : ""}
                                            </li>
                                          ))}
                                        </ul>
                                      ) : (
                                        <div style={{ display: "grid", gap: "10px" }}>
                                          {mealFoods.map((mf, mfIdx) => {
                                            const entry = dailyLog.entries.find((e) => e.id === mf.id);
                                            const status = entry?.status;
                                            const showNoteField =
                                              !!openNotes[mf.id] || Boolean(entry?.note);
                                            const preview = dailyLog.mealPreviews[mf.id];
                                            const fullItem: Item = {
                                              ...mf,
                                              day: selectedPlanDay,
                                              source: "",
                                            };
                                            return (
                                              <div
                                                key={mf.id}
                                                style={{
                                                  paddingTop: mfIdx > 0 ? "8px" : 0,
                                                  borderTop:
                                                    mfIdx > 0 ? "1px dashed #d7eae1" : "none",
                                                  display: "grid",
                                                  gap: "7px",
                                                }}
                                              >
                                                <div
                                                  style={{
                                                    fontSize: "13px",
                                                    fontWeight: 600,
                                                    color: "#0f2a24",
                                                    lineHeight: 1.4,
                                                  }}
                                                >
                                                  {mf.food}
                                                  {mf.planned ? (
                                                    <span
                                                      style={{
                                                        color: "#64748b",
                                                        fontWeight: 500,
                                                        fontSize: "12px",
                                                      }}
                                                    >
                                                      {" "}
                                                      ({mf.planned})
                                                    </span>
                                                  ) : null}
                                                </div>

                                                <div
                                                  style={{
                                                    display: "flex",
                                                    gap: "6px",
                                                    flexWrap: "wrap",
                                                  }}
                                                >
                                                  <button
                                                    type="button"
                                                    disabled={readOnly}
                                                    onClick={() => dailyLog.onTickPlanned(fullItem)}
                                                    style={{
                                                      display: "inline-flex",
                                                      alignItems: "center",
                                                      gap: "4px",
                                                      padding: "5px 10px",
                                                      borderRadius: "999px",
                                                      border:
                                                        status === "planned"
                                                          ? "1px solid #16a34a"
                                                          : "1px solid #b6ded0",
                                                      background:
                                                        status === "planned" ? "#16a34a" : "#f7fbf9",
                                                      color:
                                                        status === "planned" ? "#ffffff" : "#0d7261",
                                                      fontSize: "11.5px",
                                                      fontWeight: 700,
                                                      cursor: readOnly ? "not-allowed" : "pointer",
                                                    }}
                                                  >
                                                    {status === "planned" ? (
                                                      <Check size={12} />
                                                    ) : (
                                                      <span>☐</span>
                                                    )}
                                                    <span>Tick</span>
                                                  </button>

                                                  <button
                                                    type="button"
                                                    disabled={readOnly}
                                                    onClick={() => {
                                                      if (status === "changed") {
                                                        dailyLog.onClearEntry(mf.id);
                                                      } else {
                                                        dailyLog.onEditEntry(mf.id, {
                                                          status: "changed",
                                                          quantity: entry?.quantity ?? null,
                                                          unit: entry?.unit || "g",
                                                        });
                                                      }
                                                    }}
                                                    style={{
                                                      display: "inline-flex",
                                                      alignItems: "center",
                                                      gap: "4px",
                                                      padding: "5px 10px",
                                                      borderRadius: "999px",
                                                      border:
                                                        status === "changed"
                                                          ? "1px solid #0d7261"
                                                          : "1px solid #cbd5e1",
                                                      background:
                                                        status === "changed" ? "#0d7261" : "#ffffff",
                                                      color:
                                                        status === "changed" ? "#ffffff" : "#334155",
                                                      fontSize: "11.5px",
                                                      fontWeight: 700,
                                                      cursor: readOnly ? "not-allowed" : "pointer",
                                                    }}
                                                  >
                                                    <span>Change Plan</span>
                                                  </button>

                                                  <button
                                                    type="button"
                                                    disabled={readOnly}
                                                    onClick={() => {
                                                      if (status === "skipped") {
                                                        dailyLog.onClearEntry(mf.id);
                                                      } else {
                                                        dailyLog.onEditEntry(mf.id, {
                                                          status: "skipped",
                                                          quantity: null,
                                                          replacement_food: "",
                                                          side_foods: [],
                                                          image: "",
                                                        });
                                                      }
                                                    }}
                                                    style={{
                                                      display: "inline-flex",
                                                      alignItems: "center",
                                                      gap: "4px",
                                                      padding: "5px 10px",
                                                      borderRadius: "999px",
                                                      border:
                                                        status === "skipped"
                                                          ? "1px solid #dc2626"
                                                          : "1px solid #e2e8f0",
                                                      background:
                                                        status === "skipped" ? "#fef2f2" : "#ffffff",
                                                      color:
                                                        status === "skipped" ? "#b91c1c" : "#64748b",
                                                      fontSize: "11.5px",
                                                      fontWeight: 700,
                                                      cursor: readOnly ? "not-allowed" : "pointer",
                                                    }}
                                                  >
                                                    <span>
                                                      {status === "skipped"
                                                        ? "✓ Not Eaten"
                                                        : "Not Eaten"}
                                                    </span>
                                                  </button>
                                                </div>

                                                {entry && entry.status === "planned" && (
                                                  <div
                                                    style={{
                                                      padding: "8px 10px",
                                                      borderRadius: "10px",
                                                      background: "#ffffff",
                                                      border: "1px solid #d5ece1",
                                                      display: "grid",
                                                      gap: "6px",
                                                    }}
                                                  >
                                                    <div
                                                      style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: "6px",
                                                        flexWrap: "wrap",
                                                      }}
                                                    >
                                                      <input
                                                        type="number"
                                                        min="0.01"
                                                        max="100000"
                                                        step="any"
                                                        disabled={readOnly}
                                                        placeholder="Grams / ml"
                                                        value={entry.quantity ?? ""}
                                                        onChange={(ev) =>
                                                          dailyLog.onEditEntry(mf.id, {
                                                            quantity: ev.target.value
                                                              ? Number(ev.target.value)
                                                              : null,
                                                          })
                                                        }
                                                        style={{
                                                          width: "96px",
                                                          padding: "5px 8px",
                                                          fontSize: "12.5px",
                                                          borderRadius: "8px",
                                                          border: "1px solid #cbd5e1",
                                                        }}
                                                      />
                                                      <select
                                                        disabled={readOnly}
                                                        value={entry.unit || "g"}
                                                        onChange={(ev) =>
                                                          dailyLog.onEditEntry(mf.id, {
                                                            unit: ev.target.value,
                                                          })
                                                        }
                                                        style={{
                                                          padding: "5px 7px",
                                                          fontSize: "12.5px",
                                                          borderRadius: "8px",
                                                          border: "1px solid #cbd5e1",
                                                          background: "#ffffff",
                                                        }}
                                                      >
                                                        {dailyLog.units.map((u) => (
                                                          <option key={u}>{u}</option>
                                                        ))}
                                                      </select>

                                                      {!entry.image ? (
                                                        <label
                                                          style={{
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: "4px",
                                                            padding: "5px 8px",
                                                            borderRadius: "8px",
                                                            border: "1px dashed #99d5c4",
                                                            background: "#f8fbf9",
                                                            color: "#0d7261",
                                                            fontSize: "11.5px",
                                                            fontWeight: 600,
                                                            cursor: readOnly ? "not-allowed" : "pointer",
                                                          }}
                                                        >
                                                          <Camera size={12} />
                                                          <span>Photo</span>
                                                          <input
                                                            type="file"
                                                            accept="image/*"
                                                            disabled={readOnly}
                                                            style={{ display: "none" }}
                                                            onChange={async (ev) => {
                                                              const f = ev.target.files?.[0];
                                                              ev.target.value = "";
                                                              if (!f) return;
                                                              try {
                                                                const compressed =
                                                                  await dailyLog.onCompressPhoto(f);
                                                                dailyLog.onEditEntry(mf.id, {
                                                                  image: compressed,
                                                                });
                                                              } catch (err) {
                                                                dailyLog.onError(
                                                                  (err as Error).message,
                                                                );
                                                              }
                                                            }}
                                                          />
                                                        </label>
                                                      ) : (
                                                        <span
                                                          style={{
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: "4px",
                                                          }}
                                                        >
                                                          <img
                                                            src={entry.image}
                                                            alt="Meal photo"
                                                            style={{
                                                              width: "28px",
                                                              height: "28px",
                                                              borderRadius: "6px",
                                                              objectFit: "cover",
                                                              border: "1px solid #cbd5e1",
                                                            }}
                                                          />
                                                          {!readOnly && (
                                                            <button
                                                              type="button"
                                                              aria-label="Remove photo"
                                                              onClick={() =>
                                                                dailyLog.onEditEntry(mf.id, {
                                                                  image: undefined,
                                                                })
                                                              }
                                                              style={{
                                                                border: "none",
                                                                background: "transparent",
                                                                color: "#dc2626",
                                                                cursor: "pointer",
                                                                padding: "2px",
                                                              }}
                                                            >
                                                              <X size={13} />
                                                            </button>
                                                          )}
                                                        </span>
                                                      )}

                                                      {!showNoteField && !readOnly && (
                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            setOpenNotes((prev) => ({
                                                              ...prev,
                                                              [mf.id]: true,
                                                            }))
                                                          }
                                                          style={{
                                                            padding: "5px 8px",
                                                            borderRadius: "8px",
                                                            border: "1px solid #e2e8f0",
                                                            background: "#ffffff",
                                                            color: "#64748b",
                                                            fontSize: "11px",
                                                            cursor: "pointer",
                                                          }}
                                                        >
                                                          + Note
                                                        </button>
                                                      )}
                                                    </div>

                                                    {showNoteField && (
                                                      <input
                                                        maxLength={1000}
                                                        disabled={readOnly}
                                                        placeholder="Note (optional)"
                                                        value={entry.note || ""}
                                                        onChange={(ev) =>
                                                          dailyLog.onEditEntry(mf.id, {
                                                            note: ev.target.value,
                                                          })
                                                        }
                                                        style={{
                                                          width: "100%",
                                                          padding: "5px 8px",
                                                          fontSize: "12px",
                                                          borderRadius: "8px",
                                                          border: "1px solid #cbd5e1",
                                                        }}
                                                      />
                                                    )}
                                                  </div>
                                                )}

                                                {entry && entry.status === "changed" && (
                                                  <div
                                                    style={{
                                                      padding: "10px",
                                                      borderRadius: "10px",
                                                      background: "#f8fbf9",
                                                      border: "1px solid #b6ded0",
                                                      display: "grid",
                                                      gap: "8px",
                                                    }}
                                                  >
                                                    <IndbFoodAutocomplete
                                                      label="What did you eat? (Food / Tamil-Tanglish Juice)"
                                                      maxLength={300}
                                                      placeholder="e.g. idli, sambar, amla juice, இளநீர், poosani"
                                                      value={entry.replacement_food || ""}
                                                      quantity={entry.quantity}
                                                      unit={entry.unit || "g"}
                                                      demo={dailyLog.demo}
                                                      disabled={readOnly}
                                                      onSelectOption={(opt) => {
                                                        if (
                                                          opt.kind === "juice" &&
                                                          (!entry.unit ||
                                                            entry.unit === "g" ||
                                                            entry.unit === "piece")
                                                        ) {
                                                          dailyLog.onEditEntry(mf.id, {
                                                            unit: "ml",
                                                          });
                                                        }
                                                      }}
                                                      onChange={(nextFood) =>
                                                        dailyLog.onEditEntry(mf.id, {
                                                          replacement_food: nextFood,
                                                        })
                                                      }
                                                    />

                                                    <div
                                                      style={{
                                                        display: "flex",
                                                        alignItems: "center",
                                                        gap: "6px",
                                                        flexWrap: "wrap",
                                                      }}
                                                    >
                                                      <input
                                                        type="number"
                                                        min="0.01"
                                                        max="100000"
                                                        step="any"
                                                        disabled={readOnly}
                                                        placeholder="Grams / ml"
                                                        value={entry.quantity ?? ""}
                                                        onChange={(ev) =>
                                                          dailyLog.onEditEntry(mf.id, {
                                                            quantity: ev.target.value
                                                              ? Number(ev.target.value)
                                                              : null,
                                                          })
                                                        }
                                                        style={{
                                                          width: "96px",
                                                          padding: "5px 8px",
                                                          fontSize: "12.5px",
                                                          borderRadius: "8px",
                                                          border: "1px solid #cbd5e1",
                                                          background: "#ffffff",
                                                        }}
                                                      />
                                                      <select
                                                        disabled={readOnly}
                                                        value={entry.unit || "g"}
                                                        onChange={(ev) =>
                                                          dailyLog.onEditEntry(mf.id, {
                                                            unit: ev.target.value,
                                                          })
                                                        }
                                                        style={{
                                                          padding: "5px 7px",
                                                          fontSize: "12.5px",
                                                          borderRadius: "8px",
                                                          border: "1px solid #cbd5e1",
                                                          background: "#ffffff",
                                                        }}
                                                      >
                                                        {dailyLog.units.map((u) => (
                                                          <option key={u}>{u}</option>
                                                        ))}
                                                      </select>

                                                      {!entry.image ? (
                                                        <label
                                                          style={{
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: "4px",
                                                            padding: "5px 8px",
                                                            borderRadius: "8px",
                                                            border: "1px dashed #99d5c4",
                                                            background: "#ffffff",
                                                            color: "#0d7261",
                                                            fontSize: "11.5px",
                                                            fontWeight: 600,
                                                            cursor: readOnly ? "not-allowed" : "pointer",
                                                          }}
                                                        >
                                                          <Camera size={12} />
                                                          <span>Photo</span>
                                                          <input
                                                            type="file"
                                                            accept="image/*"
                                                            disabled={readOnly}
                                                            style={{ display: "none" }}
                                                            onChange={async (ev) => {
                                                              const f = ev.target.files?.[0];
                                                              ev.target.value = "";
                                                              if (!f) return;
                                                              try {
                                                                const compressed =
                                                                  await dailyLog.onCompressPhoto(f);
                                                                dailyLog.onEditEntry(mf.id, {
                                                                  image: compressed,
                                                                });
                                                              } catch (err) {
                                                                dailyLog.onError(
                                                                  (err as Error).message,
                                                                );
                                                              }
                                                            }}
                                                          />
                                                        </label>
                                                      ) : (
                                                        <span
                                                          style={{
                                                            display: "inline-flex",
                                                            alignItems: "center",
                                                            gap: "4px",
                                                          }}
                                                        >
                                                          <img
                                                            src={entry.image}
                                                            alt="Meal photo"
                                                            style={{
                                                              width: "28px",
                                                              height: "28px",
                                                              borderRadius: "6px",
                                                              objectFit: "cover",
                                                              border: "1px solid #cbd5e1",
                                                            }}
                                                          />
                                                          {!readOnly && (
                                                            <button
                                                              type="button"
                                                              aria-label="Remove photo"
                                                              onClick={() =>
                                                                dailyLog.onEditEntry(mf.id, {
                                                                  image: undefined,
                                                                })
                                                              }
                                                              style={{
                                                                border: "none",
                                                                background: "transparent",
                                                                color: "#dc2626",
                                                                cursor: "pointer",
                                                                padding: "2px",
                                                              }}
                                                            >
                                                              <X size={13} />
                                                            </button>
                                                          )}
                                                        </span>
                                                      )}
                                                    </div>

                                                    {(entry.side_foods || []).length > 0 && (
                                                      <div className="diet-side-foods-list">
                                                        {(entry.side_foods || []).map((sf, sIdx) => (
                                                          <div key={sIdx} className="diet-side-food-row">
                                                            <IndbFoodAutocomplete
                                                              label={`Side / Extra #${sIdx + 1}`}
                                                              maxLength={300}
                                                              placeholder="e.g. Sambar, Chutney, Juice"
                                                              value={sf.food || ""}
                                                              quantity={sf.quantity}
                                                              unit={sf.unit || "ml"}
                                                              demo={dailyLog.demo}
                                                              disabled={readOnly}
                                                              onSelectOption={(opt) => {
                                                                if (
                                                                  opt.kind === "juice" &&
                                                                  (!sf.unit ||
                                                                    sf.unit === "g" ||
                                                                    sf.unit === "piece")
                                                                ) {
                                                                  const nextSides = (
                                                                    entry.side_foods || []
                                                                  ).map((row, idx) =>
                                                                    idx === sIdx
                                                                      ? { ...row, unit: "ml" }
                                                                      : row,
                                                                  );
                                                                  dailyLog.onEditEntry(mf.id, {
                                                                    side_foods: nextSides,
                                                                  });
                                                                }
                                                              }}
                                                              onChange={(nextFood) => {
                                                                const nextSides = (
                                                                  entry.side_foods || []
                                                                ).map((row, idx) =>
                                                                  idx === sIdx
                                                                    ? { ...row, food: nextFood }
                                                                    : row,
                                                                );
                                                                dailyLog.onEditEntry(mf.id, {
                                                                  side_foods: nextSides,
                                                                });
                                                              }}
                                                            />
                                                            <div className="diet-side-qty-controls">
                                                              <label>
                                                                Qty
                                                                <input
                                                                  type="number"
                                                                  min="0.01"
                                                                  step="any"
                                                                  disabled={readOnly}
                                                                  placeholder="150"
                                                                  value={sf.quantity ?? ""}
                                                                  onChange={(ev) => {
                                                                    const num = Number(
                                                                      ev.target.value,
                                                                    );
                                                                    const nextSides = (
                                                                      entry.side_foods || []
                                                                    ).map((row, idx) =>
                                                                      idx === sIdx
                                                                        ? {
                                                                            ...row,
                                                                            quantity:
                                                                              Number.isFinite(num) &&
                                                                              num > 0
                                                                                ? num
                                                                                : null,
                                                                          }
                                                                        : row,
                                                                    );
                                                                    dailyLog.onEditEntry(mf.id, {
                                                                      side_foods: nextSides,
                                                                    });
                                                                  }}
                                                                />
                                                              </label>
                                                              <label>
                                                                Unit
                                                                <select
                                                                  disabled={readOnly}
                                                                  value={sf.unit || "ml"}
                                                                  onChange={(ev) => {
                                                                    const nextSides = (
                                                                      entry.side_foods || []
                                                                    ).map((row, idx) =>
                                                                      idx === sIdx
                                                                        ? {
                                                                            ...row,
                                                                            unit: ev.target.value,
                                                                          }
                                                                        : row,
                                                                    );
                                                                    dailyLog.onEditEntry(mf.id, {
                                                                      side_foods: nextSides,
                                                                    });
                                                                  }}
                                                                >
                                                                  {dailyLog.units.map((u) => (
                                                                    <option key={u}>{u}</option>
                                                                  ))}
                                                                </select>
                                                              </label>
                                                              {!readOnly && (
                                                                <button
                                                                  type="button"
                                                                  className="diet-photo-remove"
                                                                  onClick={() => {
                                                                    const nextSides = (
                                                                      entry.side_foods || []
                                                                    ).filter(
                                                                      (_, idx) => idx !== sIdx,
                                                                    );
                                                                    dailyLog.onEditEntry(mf.id, {
                                                                      side_foods: nextSides,
                                                                    });
                                                                  }}
                                                                >
                                                                  <X size={13} />
                                                                  <span>Remove</span>
                                                                </button>
                                                              )}
                                                            </div>
                                                          </div>
                                                        ))}
                                                      </div>
                                                    )}

                                                    {!readOnly && (
                                                      <button
                                                        type="button"
                                                        className="diet-side-add-btn"
                                                        disabled={
                                                          (entry.side_foods || []).length >= 15
                                                        }
                                                        onClick={() => {
                                                          const nextSides = [
                                                            ...(entry.side_foods || []),
                                                            { food: "", quantity: 150, unit: "ml" },
                                                          ];
                                                          dailyLog.onEditEntry(mf.id, {
                                                            side_foods: nextSides,
                                                          });
                                                        }}
                                                      >
                                                        <Plus size={13} />
                                                        <span>Add Side / Extra (e.g. Sambar)</span>
                                                      </button>
                                                    )}

                                                    {(() => {
                                                      const cal = preview?.calories ?? entry.calories;
                                                      const pro = preview?.protein ?? entry.protein;
                                                      const carb = preview?.carbs ?? entry.carbs;
                                                      const fat = preview?.fat ?? entry.fat;
                                                      const fib = preview?.fiber ?? entry.fiber;
                                                      if (
                                                        cal == null &&
                                                        pro == null &&
                                                        carb == null
                                                      ) {
                                                        return null;
                                                      }
                                                      return (
                                                        <div className="diet-combined-summary">
                                                          <div className="diet-combined-head">
                                                            <Flame size={13} />
                                                            <span>
                                                              Total:{" "}
                                                              <strong>{cal ?? "—"} kcal</strong>
                                                            </span>
                                                            <span className="diet-combined-macros">
                                                              P: {pro ?? "—"}g · C:{" "}
                                                              {carb ?? "—"}g · F: {fat ?? "—"}g
                                                              · Fib: {fib ?? "—"}g
                                                            </span>
                                                          </div>
                                                        </div>
                                                      );
                                                    })()}

                                                    <input
                                                      maxLength={1000}
                                                      disabled={readOnly}
                                                      placeholder="Replacement note (optional)"
                                                      value={entry.note || ""}
                                                      onChange={(ev) =>
                                                        dailyLog.onEditEntry(mf.id, {
                                                          note: ev.target.value,
                                                        })
                                                      }
                                                      style={{
                                                        width: "100%",
                                                        padding: "5px 8px",
                                                        fontSize: "12px",
                                                        borderRadius: "8px",
                                                        border: "1px solid #cbd5e1",
                                                        background: "#ffffff",
                                                      }}
                                                    />
                                                  </div>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <p className="care-muted">
                                No meals listed for {WEEK_DAYS[selectedPlanDay]}.
                              </p>
                            )}

                            {dailyLog && activeItems.length > 0 && (
                              <div
                                style={{
                                  display: "grid",
                                  gap: "12px",
                                  paddingTop: "10px",
                                  borderTop: "1px solid #d7eae1",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: "8px",
                                    flexWrap: "wrap",
                                  }}
                                >
                                  <button
                                    type="button"
                                    disabled={
                                      dailyLog.locked ||
                                      dailyLog.future ||
                                      dailyLog.past ||
                                      dailyLog.busy ||
                                      dailyLog.extras.length >= 30
                                    }
                                    onClick={() => {
                                      setShowExtrasSection(true);
                                      dailyLog.onAddExtra();
                                    }}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "6px",
                                      padding: "7px 12px",
                                      borderRadius: "10px",
                                      border: "1px solid #b6ded0",
                                      background: "#ffffff",
                                      color: "#0d7261",
                                      fontSize: "12.5px",
                                      fontWeight: 700,
                                      cursor:
                                        dailyLog.locked || dailyLog.future || dailyLog.past
                                          ? "not-allowed"
                                          : "pointer",
                                    }}
                                  >
                                    <Plus size={14} />
                                    <span>
                                      Add Extra / Outside Food
                                      {dailyLog.extras.length > 0
                                        ? ` (${dailyLog.extras.length})`
                                        : ""}
                                    </span>
                                  </button>

                                  {dailyLog.locked && (
                                    <button
                                      type="button"
                                      disabled={dailyLog.busy}
                                      onClick={dailyLog.onDownloadReport}
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "6px",
                                        padding: "8px 14px",
                                        borderRadius: "10px",
                                        background: "#0d7261",
                                        border: "none",
                                        color: "#ffffff",
                                        fontSize: "12.5px",
                                        fontWeight: 700,
                                        cursor: "pointer",
                                      }}
                                    >
                                      <FileSpreadsheet size={14} />
                                      <span>Download My Food Report</span>
                                    </button>
                                  )}
                                </div>

                                {(showExtrasSection || dailyLog.extras.length > 0) &&
                                  dailyLog.extras.length > 0 && (
                                    <div style={{ display: "grid", gap: "10px" }}>
                                      {dailyLog.extras.map((ex, idx) => {
                                        const ro =
                                          dailyLog.locked ||
                                          dailyLog.future ||
                                          dailyLog.past ||
                                          dailyLog.busy;
                                        return (
                                          <div
                                            key={idx}
                                            style={{
                                              padding: "10px 12px",
                                              borderRadius: "12px",
                                              background: "#ffffff",
                                              border: "1px solid #d5ece1",
                                              display: "grid",
                                              gap: "8px",
                                            }}
                                          >
                                            <IndbFoodAutocomplete
                                              label={`Extra / Outside food #${idx + 1}`}
                                              value={ex.food}
                                              maxLength={2000}
                                              placeholder="Enter food or Tamil/Tanglish juice name"
                                              quantity={ex.quantity}
                                              unit={ex.unit || "g"}
                                              demo={dailyLog.demo}
                                              disabled={ro}
                                              onSelectOption={(opt) => {
                                                if (
                                                  opt.kind === "juice" &&
                                                  (!ex.unit ||
                                                    ex.unit === "g" ||
                                                    ex.unit === "piece")
                                                ) {
                                                  dailyLog.onUpdateExtra(idx, {
                                                    unit: "ml",
                                                  });
                                                }
                                              }}
                                              onChange={(nextFood) =>
                                                dailyLog.onUpdateExtra(idx, {
                                                  food: nextFood,
                                                })
                                              }
                                            />
                                            <div
                                              style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: "6px",
                                                flexWrap: "wrap",
                                              }}
                                            >
                                              <input
                                                type="number"
                                                min="0.01"
                                                step="any"
                                                disabled={ro}
                                                placeholder="Qty"
                                                value={ex.quantity || ""}
                                                onChange={(ev) =>
                                                  dailyLog.onUpdateExtra(idx, {
                                                    quantity: Number(ev.target.value),
                                                  })
                                                }
                                                style={{
                                                  width: "96px",
                                                  padding: "5px 8px",
                                                  fontSize: "12.5px",
                                                  borderRadius: "8px",
                                                  border: "1px solid #cbd5e1",
                                                }}
                                              />
                                              <select
                                                disabled={ro}
                                                value={ex.unit || "g"}
                                                onChange={(ev) =>
                                                  dailyLog.onUpdateExtra(idx, {
                                                    unit: ev.target.value,
                                                  })
                                                }
                                                style={{
                                                  padding: "5px 7px",
                                                  fontSize: "12.5px",
                                                  borderRadius: "8px",
                                                  border: "1px solid #cbd5e1",
                                                  background: "#ffffff",
                                                }}
                                              >
                                                {dailyLog.units.map((u) => (
                                                  <option key={u}>{u}</option>
                                                ))}
                                              </select>
                                              {!ex.image ? (
                                                <label
                                                  style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    gap: "4px",
                                                    padding: "5px 8px",
                                                    borderRadius: "8px",
                                                    border: "1px dashed #99d5c4",
                                                    background: "#f8fbf9",
                                                    color: "#0d7261",
                                                    fontSize: "11.5px",
                                                    fontWeight: 600,
                                                    cursor: ro ? "not-allowed" : "pointer",
                                                  }}
                                                >
                                                  <Camera size={12} />
                                                  <span>Photo</span>
                                                  <input
                                                    type="file"
                                                    accept="image/*"
                                                    disabled={ro}
                                                    style={{ display: "none" }}
                                                    onChange={async (ev) => {
                                                      const f = ev.target.files?.[0];
                                                      ev.target.value = "";
                                                      if (!f) return;
                                                      try {
                                                        const compressed =
                                                          await dailyLog.onCompressPhoto(f);
                                                        dailyLog.onUpdateExtra(idx, {
                                                          image: compressed,
                                                        });
                                                      } catch (err) {
                                                        dailyLog.onError((err as Error).message);
                                                      }
                                                    }}
                                                  />
                                                </label>
                                              ) : (
                                                <span
                                                  style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    gap: "4px",
                                                  }}
                                                >
                                                  <img
                                                    src={ex.image}
                                                    alt="Extra meal"
                                                    style={{
                                                      width: "28px",
                                                      height: "28px",
                                                      borderRadius: "6px",
                                                      objectFit: "cover",
                                                      border: "1px solid #cbd5e1",
                                                    }}
                                                  />
                                                  {!ro && (
                                                    <button
                                                      type="button"
                                                      aria-label="Remove photo"
                                                      onClick={() =>
                                                        dailyLog.onUpdateExtra(idx, {
                                                          image: undefined,
                                                        })
                                                      }
                                                      style={{
                                                        border: "none",
                                                        background: "transparent",
                                                        color: "#dc2626",
                                                        cursor: "pointer",
                                                        padding: "2px",
                                                      }}
                                                    >
                                                      <X size={13} />
                                                    </button>
                                                  )}
                                                </span>
                                              )}
                                              {!ro && (
                                                <button
                                                  type="button"
                                                  onClick={() => dailyLog.onRemoveExtra(idx)}
                                                  style={{
                                                    display: "inline-flex",
                                                    alignItems: "center",
                                                    gap: "4px",
                                                    padding: "5px 9px",
                                                    borderRadius: "8px",
                                                    border: "1px solid #fecaca",
                                                    background: "#fef2f2",
                                                    color: "#dc2626",
                                                    fontSize: "11.5px",
                                                    fontWeight: 600,
                                                    cursor: "pointer",
                                                  }}
                                                >
                                                  <Trash2 size={12} />
                                                  <span>Remove</span>
                                                </button>
                                              )}
                                            </div>
                                            <input
                                              maxLength={1000}
                                              disabled={ro}
                                              placeholder="Hotel / restaurant or preparation note (optional)"
                                              value={ex.note || ""}
                                              onChange={(ev) =>
                                                dailyLog.onUpdateExtra(idx, {
                                                  note: ev.target.value,
                                                })
                                              }
                                              style={{
                                                width: "100%",
                                                padding: "5px 8px",
                                                fontSize: "12px",
                                                borderRadius: "8px",
                                                border: "1px solid #cbd5e1",
                                              }}
                                            />
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}

                                {!dailyLog.locked && !dailyLog.future && !dailyLog.past && (
                                  <div
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "space-between",
                                      gap: "10px",
                                      flexWrap: "wrap",
                                      padding: "10px 12px",
                                      borderRadius: "12px",
                                      background: "#ffffff",
                                      border: "1px solid #cde5da",
                                    }}
                                  >
                                    <label
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "8px",
                                        fontSize: "12.5px",
                                        color: "#1e293b",
                                        cursor: "pointer",
                                      }}
                                    >
                                      <input
                                        type="checkbox"
                                        disabled={dailyLog.busy}
                                        checked={dailyLog.confirmed}
                                        onChange={(ev) =>
                                          dailyLog.onSetConfirmed(ev.target.checked)
                                        }
                                      />
                                      <span>
                                        Reviewed ({dailyLog.entries.length} /{" "}
                                        {dailyLog.items.length || dayItems.length} meals ticked).
                                        Submit sends to your coach.
                                      </span>
                                    </label>
                                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                      <button
                                        type="button"
                                        disabled={dailyLog.busy}
                                        onClick={() => dailyLog.onSave(false)}
                                        style={{
                                          padding: "7px 14px",
                                          borderRadius: "10px",
                                          border: "1px solid #cbd5e1",
                                          background: "#ffffff",
                                          color: "#0f2a24",
                                          fontSize: "12.5px",
                                          fontWeight: 700,
                                          cursor: "pointer",
                                        }}
                                      >
                                        Save Draft
                                      </button>
                                      <button
                                        type="button"
                                        disabled={
                                          dailyLog.busy ||
                                          !dailyLog.confirmed ||
                                          dailyLog.entries.length <
                                            (dailyLog.items.length || dayItems.length)
                                        }
                                        onClick={() => dailyLog.onSave(true)}
                                        style={{
                                          display: "inline-flex",
                                          alignItems: "center",
                                          gap: "5px",
                                          padding: "7px 14px",
                                          borderRadius: "10px",
                                          border: "none",
                                          background:
                                            dailyLog.busy ||
                                            !dailyLog.confirmed ||
                                            dailyLog.entries.length <
                                              (dailyLog.items.length || dayItems.length)
                                              ? "#94a3b8"
                                              : "#0d7261",
                                          color: "#ffffff",
                                          fontSize: "12.5px",
                                          fontWeight: 700,
                                          cursor:
                                            dailyLog.busy ||
                                            !dailyLog.confirmed ||
                                            dailyLog.entries.length <
                                              (dailyLog.items.length || dayItems.length)
                                              ? "not-allowed"
                                              : "pointer",
                                        }}
                                      >
                                        <Check size={14} />
                                        <span>Submit Report</span>
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </>
                          )
                        )}
                      </div>
                    );
                  })()}
                </>
              )}
              {section === "wellness" && (
                <>
                  <div className="care-section-head">
                    <div>
                      <h4>
                        <Moon size={18} /> Daily wellbeing check-in
                      </h4>
                      <p>
                        {admin
                          ? "Record on the client’s behalf when needed."
                          : "A quick check-in for your coach. No Google account needed."}
                      </p>
                    </div>
                    <Activity size={24} />
                  </div>
                  <div className="care-grid">
                    <NumberField
                      label="Daily hydration (L)"
                      max={30}
                      value={wellness.water}
                      onChange={(n) => updateWellness({ water: n })}
                    />
                    <label>
                      Sleep time
                      <input
                        type="time"
                        value={wellness.sleep}
                        onChange={(e) =>
                          updateWellness({ sleep: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Wake-up time
                      <input
                        type="time"
                        value={wellness.wake}
                        onChange={(e) =>
                          updateWellness({ wake: e.target.value })
                        }
                      />
                    </label>
                    <NumberField
                      label="Night awakenings (count)"
                      max={100}
                      value={wellness.awakenings}
                      onChange={(n) => updateWellness({ awakenings: n })}
                    />
                    <label>
                      Fitness focus
                      <input
                        maxLength={300}
                        value={wellness.fitness}
                        placeholder="e.g. Walking, strength, yoga"
                        onChange={(e) =>
                          updateWellness({ fitness: e.target.value })
                        }
                      />
                    </label>
                    <NumberField
                      label="Fitness duration (minutes)"
                      max={1440}
                      value={wellness.minutes}
                      onChange={(n) => updateWellness({ minutes: n })}
                    />
                    {profile.fields.map((f) => (
                      <label key={f.id}>
                        {f.label}
                        <input
                          maxLength={1000}
                          value={wellness.custom[f.id] || ""}
                          onChange={(e) =>
                            updateWellness({
                              custom: {
                                ...wellness.custom,
                                [f.id]: e.target.value,
                              },
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                  <p className="care-muted">
                    Water target: {format(chart.targets.water)} L. Leave
                    unrecorded fields empty.
                  </p>
                  <button
                    type="button"
                    className="care-primary"
                    disabled={date > today()}
                    onClick={() =>
                      void run(async () => {
                        if (admin && dirtyParts.profile) await saveProfile();
                        await request("/care/wellness" + query, "PUT", {
                          ...wellness,
                          custom: Object.fromEntries(
                            Object.entries(wellness.custom).filter(([k]) =>
                              profile.fields.some((f) => f.id === k),
                            ),
                          ),
                        });
                        setWellness((w) =>
                          w ? { ...w, version: w.version + 1 } : w,
                        );
                        setDirtyParts((p) => ({ ...p, wellness: false }));
                      }, "Daily check-in saved.")
                    }
                  >
                    <Save size={16} />
                    Save check-in
                  </button>
                  {date > today() && (
                    <p className="care-muted">
                      Check-ins open on the selected date.
                    </p>
                  )}
                </>
              )}
              {section === "documents" && (
                <>
                  <div className="care-section-head">
                    <div>
                      <h4>Documents &amp; weekly history</h4>
                      <p>
                        {admin
                          ? "Reference notes and lab reports stay private. Share only the weekly plan you choose."
                          : "Download weekly documents and upload lab reports for your coach."}
                      </p>
                    </div>
                    <FileText size={24} />
                  </div>
                  <div className="care-grid">
                    {admin && (
                      <label>
                        Document type
                        <select
                          value={kind}
                          onChange={(e) => {
                            setKind(e.target.value);
                            setShare(false);
                          }}
                        >
                          <option value="reference">
                            Private reference (Word / notes)
                          </option>
                          <option value="lab">Private lab report</option>
                          <option value="weekly">Weekly plan document</option>
                        </select>
                      </label>
                    )}
                    <label>
                      Document title
                      <input
                        value={fileTitle}
                        maxLength={300}
                        onChange={(e) => setFileTitle(e.target.value)}
                        placeholder="e.g. Week 2 nourishment plan"
                      />
                    </label>
                    {admin && kind === "weekly" && (
                      <label>
                        Week number
                        <input
                          type="number"
                          min={1}
                          max={1000}
                          value={fileWeek}
                          onChange={(e) => setFileWeek(Number(e.target.value))}
                        />
                      </label>
                    )}
                    <label>
                      Choose document · up to 4 MB
                      <input
                        key={uploadKey}
                        type="file"
                        accept=".pdf,.docx,.xlsx,.jpg,.jpeg,.png"
                        onChange={(e) => setFile(e.target.files?.[0] || null)}
                      />
                    </label>
                  </div>
                  {admin && kind === "weekly" && (
                    <label className="care-check">
                      <input
                        type="checkbox"
                        checked={share}
                        onChange={(e) => setShare(e.target.checked)}
                      />
                      Make this weekly plan visible to this client
                    </label>
                  )}
                  <div className="care-actions">
                    <button
                      type="button"
                      className="care-primary"
                      disabled={!file}
                      onClick={() => void run(upload, "Document uploaded.")}
                    >
                      <Plus size={16} />
                      Upload{" "}
                      {admin && kind === "weekly" && share
                        ? "& share plan"
                        : "document"}
                    </button>
                    <span className="care-muted">
                      PDF, Word, Excel, JPG or PNG
                    </span>
                  </div>
                  <div className="care-documents">
                    {data.files.map((f) => (
                      <article key={f.id}>
                        <FileText size={22} />
                        <div>
                          <strong>
                            {f.week ? `W${f.week} · ` : ""}
                            {f.title}
                          </strong>
                          <small>
                            {f.name} · {f.created_at.slice(0, 10)} ·{" "}
                            {f.shared
                              ? "Shared with client"
                              : admin
                                ? "Private reference"
                                : "Shared with your coach"}
                          </small>
                        </div>
                        <button
                          type="button"
                          aria-label={`Download ${f.name}`}
                          onClick={() =>
                            void run(
                              () => download("/care/files/" + f.id, f.name),
                              "Document downloaded.",
                            )
                          }
                        >
                          <Download size={16} />
                        </button>
                      </article>
                    ))}
                  </div>
                  {!data.files.length && (
                    <p className="care-muted">No documents yet.</p>
                  )}
                  <h4>Published weekly plans</h4>
                  {!profile.joined && (
                    <p className="care-muted">
                      {admin
                        ? "Set a joining date in Client setup to show W1, W2 and later weeks."
                        : "Your coach can set your joining date to show week numbers."}
                    </p>
                  )}
                  <div className="care-history">
                    {data.plans.map((p) => {
                      const dlName = String(p.source_file_name || `${p.title}.xlsx`).replace(
                        /(\.xlsx)+$/i,
                        ".xlsx",
                      );
                      return (
                        <article
                          key={p.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: "12px",
                            flexWrap: "wrap",
                          }}
                        >
                          <div>
                            <strong>
                              {p.program_week
                                ? `W${p.program_week} · `
                                : weekAt(profile.joined, p.week)
                                  ? `W${weekAt(profile.joined, p.week)} · `
                                  : ""}
                              {p.title}
                            </strong>
                            <small style={{ display: "block" }}>
                              Week starting {p.week}
                              {p.source_file_name ? ` · ${dlName}` : ""}
                            </small>
                          </div>
                          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                            <button
                              type="button"
                              onClick={() => void openPlanChartModal(p)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                padding: "6px 12px",
                                borderRadius: "8px",
                                background: "#0d7261",
                                border: "none",
                                color: "#ffffff",
                                fontSize: "12px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              <Eye size={13} />
                              <span>View Chart</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void run(
                                  () =>
                                    download(
                                      `/plans/${encodeURIComponent(p.id)}/source.xlsx`,
                                      dlName,
                                    ),
                                  "Downloaded weekly diet Excel.",
                                )
                              }
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "5px",
                                padding: "6px 12px",
                                borderRadius: "8px",
                                background: "#ecfdf5",
                                border: "1px solid #a7f3d0",
                                color: "#065f46",
                                fontSize: "12px",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              <Download size={13} />
                              <span>Download Excel</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  {!data.plans.length && (
                    <p className="care-muted">
                      No published weekly plans assigned yet.
                    </p>
                  )}
                </>
              )}
              {section === "setup" && (
                <>
                  {admin && (
                    <>
                      <h4>Client setup</h4>
                      <div className="care-grid">
                        <label>
                          Joining date
                          <input
                            type="date"
                            value={profile.joined || ""}
                            onChange={(e) =>
                              updateProfile({ joined: e.target.value || null })
                            }
                          />
                        </label>
                      </div>
                      <label>
                        Private coach notes
                        <textarea
                          value={profile.private_notes || ""}
                          maxLength={20000}
                          onChange={(e) =>
                            updateProfile({ private_notes: e.target.value })
                          }
                          placeholder="Reference observations for planning. Never included in client charts or downloads."
                        />
                      </label>
                      <details className="care-details" open>
                        <summary>Default daily targets</summary>
                        <p>
                          Use your client-specific targets. No nutritional
                          targets are assigned automatically.
                        </p>
                        <div className="care-grid">
                          {["calories_min", ...nutrients, "water"].map((k) => (
                            <NumberField
                              key={k}
                              label={
                                k === "calories"
                                  ? "Energy maximum (kcal)"
                                  : labels[k]
                              }
                              value={profile.targets[k as keyof Targets]}
                              onChange={(n) =>
                                updateProfile({
                                  targets: { ...profile.targets, [k]: n },
                                })
                              }
                            />
                          ))}
                        </div>
                      </details>
                      <details className="care-details">
                        <summary>Extra daily tracking fields</summary>
                        <p>
                          Add a question once; it appears in the client’s daily
                          check-in.
                        </p>
                        {profile.fields.map((f, i) => (
                          <label key={f.id}>
                            Field {i + 1}
                            <input
                              value={f.label}
                              maxLength={300}
                              onChange={(e) =>
                                updateProfile({
                                  fields: profile.fields.map((x) =>
                                    x.id === f.id
                                      ? { ...x, label: e.target.value }
                                      : x,
                                  ),
                                })
                              }
                            />
                          </label>
                        ))}
                        <button
                          type="button"
                          disabled={profile.fields.length >= 20}
                          onClick={() =>
                            updateProfile({
                              fields: [
                                ...profile.fields,
                                { id: crypto.randomUUID(), label: "" },
                              ],
                            })
                          }
                        >
                          <Plus size={16} />
                          Add tracking field
                        </button>
                      </details>
                    </>
                  )}
                  <h4>Lab &amp; diagnostic test checklist</h4>
                  <p className="care-muted">
                    Your supplied ChatHeal checklist, tracked per client.
                    Completion is marked by the coach.
                  </p>
                  {!admin && profile.report_due_date && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "12px",
                        flexWrap: "wrap",
                        padding: "12px 14px",
                        borderRadius: "12px",
                        background:
                          profile.report_due_date < today()
                            ? "#fef2f2"
                            : "#ecfdf5",
                        border:
                          profile.report_due_date < today()
                            ? "1px solid #fecaca"
                            : "1px solid #a7f3d0",
                        color:
                          profile.report_due_date < today()
                            ? "#991b1b"
                            : "#065f46",
                      }}
                    >
                      <span style={{ fontSize: "13px", fontWeight: 600 }}>
                        {profile.report_due_date < today()
                          ? `Report submission deadline passed (${new Date(
                              profile.report_due_date + "T00:00:00",
                            ).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}). Please upload your test report as soon as possible.`
                          : `Please submit your lab test report by ${new Date(
                              profile.report_due_date + "T00:00:00",
                            ).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}.`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSection("documents")}
                        style={{
                          fontSize: "12px",
                          fontWeight: 600,
                          padding: "6px 12px",
                          minHeight: "32px",
                        }}
                      >
                        Upload report →
                      </button>
                    </div>
                  )}
                  <div className="care-checklist">
                    {profile.tests.map((t) => (
                      <label className="care-check" key={t.id}>
                        <input
                          type="checkbox"
                          disabled={!admin}
                          checked={t.done}
                          onChange={(e) =>
                            updateProfile({
                              tests: profile.tests.map((x) =>
                                x.id === t.id
                                  ? { ...x, done: e.target.checked }
                                  : x,
                              ),
                            })
                          }
                        />
                        <span>
                          <strong>{t.category}</strong>
                          <small>{t.tests}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                  {admin && (
                    <button
                      type="button"
                      className="care-primary"
                      onClick={() =>
                        void run(
                          saveProfile,
                          "Client setup saved. Defaults apply to new charts.",
                        )
                      }
                    >
                      <Save size={16} />
                      Save client setup
                    </button>
                  )}
                </>
              )}
            </fieldset>
          </>
        )
      )}
      {weeklyPlanPreview &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={weeklyPlanPreview.title}
            onClick={() => setWeeklyPlanPreview(null)}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(15, 23, 42, 0.72)",
              backdropFilter: "blur(6px)",
              zIndex: 9999,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: "16px",
              boxSizing: "border-box",
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                background: "#ffffff",
                borderRadius: "16px",
                padding: "18px 22px",
                width: "min(1380px, calc(100vw - 32px))",
                maxWidth: "100%",
                height: "min(860px, calc(100vh - 32px))",
                maxHeight: "calc(100vh - 32px)",
                boxSizing: "border-box",
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                boxShadow: "0 28px 70px rgba(15, 23, 42, 0.35)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  flexWrap: "wrap",
                  flexShrink: 0,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                  <FileSpreadsheet size={20} style={{ color: "#0d7261", flexShrink: 0 }} />
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ fontSize: "16px", color: "#0f2a24", display: "block" }}>
                      {weeklyPlanPreview.title}
                    </strong>
                    <div style={{ fontSize: "12px", color: "#64748b" }}>
                      Week starting {weeklyPlanPreview.week} · {weeklyPlanPreview.filename}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => printWeeklyChart(weeklyPlanPreview)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "7px 14px",
                      borderRadius: "10px",
                      background: "#0d7261",
                      border: "none",
                      color: "#ffffff",
                      fontWeight: 700,
                      fontSize: "12.5px",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Printer size={14} />
                    <span>Print Wall Chart</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void run(
                        () =>
                          download(
                            `/plans/${encodeURIComponent(weeklyPlanPreview.planId)}/source.xlsx`,
                            weeklyPlanPreview.filename,
                          ),
                        "Downloaded weekly diet Excel.",
                      )
                    }
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      padding: "7px 14px",
                      borderRadius: "10px",
                      background: "#ecfdf5",
                      border: "1px solid #a7f3d0",
                      color: "#065f46",
                      fontWeight: 700,
                      fontSize: "12.5px",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Download size={14} />
                    <span>Download .xlsx</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Close weekly chart"
                    onClick={() => setWeeklyPlanPreview(null)}
                    style={{
                      width: "34px",
                      height: "34px",
                      borderRadius: "999px",
                      border: "1px solid #e2e8f0",
                      background: "#f8fafc",
                      display: "grid",
                      placeItems: "center",
                      cursor: "pointer",
                      flexShrink: 0,
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div
                style={{
                  overflow: "auto",
                  border: "1px solid #cbd5e1",
                  borderRadius: "12px",
                  flex: 1,
                  minHeight: 0,
                  minWidth: 0,
                }}
              >
                {weeklyPlanPreview.rows.length > 0 ? (
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "separate",
                      borderSpacing: 0,
                      fontSize: "12.5px",
                      tableLayout: "auto",
                    }}
                  >
                    <thead>
                      <tr>
                        {weeklyPlanPreview.rows[0].map((head, idx) => (
                          <th
                            key={idx}
                            style={{
                              position: "sticky",
                              top: 0,
                              ...(idx === 0
                                ? { left: 0, zIndex: 4, width: "108px", minWidth: "100px" }
                                : { zIndex: 2, minWidth: "155px", maxWidth: "260px" }),
                              background: "#0d7261",
                              color: "#ffffff",
                              textAlign: "left",
                              verticalAlign: "middle",
                              padding: "11px 14px",
                              fontSize: "11.5px",
                              fontWeight: 700,
                              letterSpacing: "0.02em",
                              textTransform: "uppercase",
                              borderRight: "1px solid rgba(255,255,255,0.18)",
                              borderBottom: "1px solid #09594c",
                            }}
                          >
                            {head}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {weeklyPlanPreview.rows.slice(1).map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          style={{ background: rIdx % 2 === 0 ? "#ffffff" : "#f8fafc" }}
                        >
                          {weeklyPlanPreview.rows[0].map((_, cIdx) => {
                            const cellVal = String(row[cIdx] || "").trim();
                            const dayIdx = cIdx - 1;
                            const isDone =
                              cIdx > 0 &&
                              !!chartTicks[
                                tickKey(weeklyPlanPreview.planId, dayIdx, row[0])
                              ];
                            return (
                              <td
                                key={cIdx}
                                style={{
                                  padding: "11px 14px",
                                  borderBottom: "1px solid #e2e8f0",
                                  borderRight: "1px solid #e2e8f0",
                                  verticalAlign: cIdx === 0 ? "middle" : "top",
                                  ...(cIdx === 0
                                    ? {
                                        width: "145px",
                                        minWidth: "130px",
                                        fontWeight: 700,
                                        textTransform: "uppercase",
                                        fontSize: "11.5px",
                                        letterSpacing: "0.03em",
                                        color: "#0f4c3a",
                                        position: "sticky",
                                        left: 0,
                                        zIndex: 1,
                                        background: "#f0fdf9",
                                      }
                                    : {
                                        minWidth: "165px",
                                        maxWidth: "260px",
                                        fontWeight: 400,
                                        color: "#1e293b",
                                        background: isDone ? "#f0fdf4" : undefined,
                                      }),
                                  whiteSpace: "pre-wrap",
                                  overflowWrap: "break-word",
                                  lineHeight: 1.5,
                                }}
                              >
                                {cIdx === 0 ? (
                                  cellVal || "—"
                                ) : cellVal ? (
                                  <div style={{ display: "grid", gap: "8px" }}>
                                    <div>{cellVal}</div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        toggleMealTick(
                                          weeklyPlanPreview.planId,
                                          dayIdx,
                                          row[0],
                                        )
                                      }
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: "5px",
                                        width: "fit-content",
                                        padding: "4px 10px",
                                        borderRadius: "999px",
                                        border: isDone
                                          ? "1px solid #16a34a"
                                          : "1px solid #99d5c4",
                                        background: isDone ? "#16a34a" : "#f7fbf9",
                                        color: isDone ? "#ffffff" : "#0d7261",
                                        fontSize: "11.5px",
                                        fontWeight: 700,
                                        cursor: "pointer",
                                      }}
                                    >
                                      {isDone ? (
                                        <>
                                          <Check size={12} />
                                          <span>Done</span>
                                        </>
                                      ) : (
                                        <>
                                          <span>☐</span>
                                          <span>Mark Done</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                ) : (
                                  "—"
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div style={{ padding: "24px", textAlign: "center", color: "#64748b" }}>
                    No meals found in this weekly plan.
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
