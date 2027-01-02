import { initialContent, initialFoods } from "./data";
export type RecordData = Record<string, any>;
export const today = () => new Date().toLocaleDateString("en-CA");
const seed = () => {
  const slots = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + 1 + Math.floor(i / 2));
    d.setHours(i % 2 ? 16 : 10, 0, 0, 0);
    return { id: "s" + i, starts_at: d.toISOString(), minutes: 30 };
  });
  return {
    users: [
      {
        id: "client",
        name: "Bharath",
        email: "client@chatheal.local",
        goal: 2000,
        role: "client",
        active: 1,
      },
      {
        id: "priya",
        name: "Priya Sharma",
        email: "priya@chatheal.local",
        goal: 1800,
        role: "client",
        active: 1,
      },
    ],
    content: initialContent,
    foods: initialFoods,
    slots,
    appointments: [
      {
        id: "a1",
        user_id: "client",
        slot_id: "s2",
        status: "confirmed",
        note: "Weekly wellness check-in",
      },
    ],
    live: [
      {
        id: "live1",
        title: "Your weekly reset",
        starts_at: slots[2].starts_at,
        minutes: 30,
        client_id: "client",
      },
    ],
    logs: Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - i);
      return ["0", "2", "3", "4"].map((food, j) => ({
        id: `l${i}${j}`,
        user_id: "client",
        food_id: food,
        date: d.toLocaleDateString("en-CA"),
        meal: ["Breakfast", "Lunch", "Lunch", "Snack"][j],
        grams: [180, 250, 150, 100][j] + i * 12,
      }));
    }).flat(),
  };
};
export function demoUser(admin: boolean) {
  if (admin) {
    return {
      id: "coach",
      name: "Ananya",
      email: "coach@chatheal.local",
      role: "admin",
      goal: 2000,
    };
  }

  // Check if demo client has completed demo assessment form
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem("chatheal_client_assessment_client");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.fullName) {
          const w = parseFloat(parsed.weightKg) || 68;
          const h = parseFloat(parsed.heightCm) || 165;
          const hM = h / 100;
          const calcBmi = parseFloat((w / (hM * hM)).toFixed(1));
          let goalKcal = 1900;
          if (parsed.weightKg && parsed.heightCm) {
            goalKcal = Math.round(10 * w + 6.25 * h - 5 * (parseFloat(parsed.age) || 30) + 200);
            if (goalKcal < 1400) goalKcal = 1500;
            if (goalKcal > 2500) goalKcal = 2200;
          }
          return {
            id: "client",
            name: parsed.fullName,
            email: parsed.email || `${parsed.fullName.toLowerCase().replace(/[^a-z0-9]/g, "")}@chatheal.com`,
            phone: parsed.contactNumber,
            goal: goalKcal,
            role: "client",
            active: 1,
            weight: w,
            height: h,
            bmi: calcBmi,
            age: parsed.age || "30",
            bloodGroup: parsed.bloodGroup || "O+",
            waist: parsed.waistCm || "-",
            hip: parsed.hipCm || "-",
            chest: parsed.chestCm || "-",
            arm: parsed.armCm || "-",
            thigh: parsed.thighCm || "-",
            mainGoal: parsed.mainGoal || "Personalized Whole-Food Nutrition",
            dietPreference: parsed.dietType || parsed.dietPreference || "Balanced Whole Food",
            dietType: parsed.dietType || "Balanced Whole Food",
            sleepHours: parsed.totalSleepHours || "7-8",
            sleepTime: parsed.sleepTime || "10:30 PM",
            wakeTime: parsed.wakeTime || "06:30 AM",
            healthConcerns: parsed.otherHealthConcerns || "General Vitality & Wellness",
            assessment: parsed,
          };
        }
      }
    } catch {}
  }

  return seed().users[0];
}
export function apiBase(): string {
  if (
    typeof window !== "undefined" &&
    window.location.hostname.endsWith(".pages.dev")
  ) {
    return "/api";
  }
  return (
    process.env.NEXT_PUBLIC_API_URL ||
    "https://chatheal-backend-production-97a1f9cc.up.railway.app/api"
  );
}

export async function api(
  path: string,
  method = "GET",
  body?: RecordData,
  demo = false,
  admin = false,
): Promise<any> {
  if (!demo) {
    const res = await fetch(
      apiBase() + path,
      {
        method,
        signal: AbortSignal.timeout(25000),
        credentials: "include",
        headers: { "Content-Type": "application/json", "X-Portal": "client" },
        body: body ? JSON.stringify(body) : undefined,
      },
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Request failed");
    return data;
  }
  const key = "chatheal-demo-v1";
  const db = JSON.parse(localStorage.getItem(key) || "null") || seed();
  const url = new URL(path, "http://demo");
  const parts = url.pathname.split("/").filter(Boolean);
  const [type, id, action] = parts;
  let result: any;
  const uid = admin ? url.searchParams.get("user_id") || "client" : "client";
  const newId = () => crypto.randomUUID();
  const enrich = (l: RecordData) => {
    const f = db.foods.find((x: RecordData) => x.id === l.food_id) || db.foods[0];
    return {
      ...l,
      name: l.name || f?.name || "Nourish Meal",
      ...Object.fromEntries(
        ["calories", "protein", "carbs", "fat"].map((k) => [
          k,
          f ? ((f[k] || 0) * (l.grams || 100)) / 100 : (l[k] || 0),
        ]),
      ),
    };
  };
  if (type === "auth") {
    result = demoUser(admin);
  } else if (type === "profile") {
    result = { ...demoUser(admin), ...body };
    if (!admin) Object.assign(db.users[0], body);
  } else if (type === "clients") {
    if (method === "POST") {
      db.users.push({ ...body, id: newId(), role: "client", active: 1 });
    }
    if (method === "PATCH") {
      Object.assign(
        db.users.find((u: RecordData) => u.id === id),
        body,
      );
    }
    result = db.users;
  } else if (type === "content") {
    if (method === "POST") db.content.push({ ...body, id: newId() });
    if (method === "PUT")
      Object.assign(
        db.content.find((c: RecordData) => c.id === id),
        body,
      );
    if (method === "DELETE")
      db.content = db.content.filter((c: RecordData) => c.id !== id);
    result = db.content.filter((c: RecordData) => admin || c.published);
  } else if (type === "foods")
    result = {
      items: db.foods.filter((f: RecordData) =>
        f.name
          .toLowerCase()
          .includes((url.searchParams.get("q") || "").toLowerCase()),
      ),
      source: "Demo foods · illustrative values per 100 g",
    };
  else if (type === "logs") {
    if (method === "POST")
      db.logs.push({ ...body, id: newId(), user_id: "client" });
    if (method === "DELETE")
      db.logs = db.logs.filter((l: RecordData) => l.id !== id);
    result = db.logs
      .filter(
        (l: RecordData) =>
          l.user_id === uid && l.date === url.searchParams.get("date"),
      )
      .map(enrich);
  } else if (type === "progress") {
    const totals: RecordData = {};
    db.logs
      .filter((l: RecordData) => l.user_id === uid)
      .map(enrich)
      .forEach(
        (l: RecordData) =>
          (totals[l.date] = (totals[l.date] || 0) + l.calories),
      );
    result = Object.entries(totals)
      .map(([date, calories]) => ({ date, calories }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7);
  } else if (type === "slots") {
    if (method === "POST") db.slots.push({ ...body, id: newId() });
    result = db.slots.filter(
      (s: RecordData) =>
        Date.parse(s.starts_at) > Date.now() &&
        !db.appointments.some(
          (a: RecordData) => a.slot_id === s.id && a.status === "confirmed",
        ),
    );
  } else if (type === "appointments") {
    if (method === "POST") {
      if (
        db.appointments.some(
          (a: RecordData) =>
            a.slot_id === body?.slot_id && a.status === "confirmed",
        )
      )
        throw new Error("Slot is already booked");
      db.appointments.push({
        ...body,
        id: newId(),
        user_id: "client",
        status: "confirmed",
      });
    }
    if (method === "PATCH")
      Object.assign(
        db.appointments.find((a: RecordData) => a.id === id),
        body,
      );
    if (method === "DELETE") {
      const target = db.appointments.find((a: RecordData) => a.id === id);
      if (target) {
        target.status = "cancelled";
        target.cancel_reason = String(body?.reason || "").trim();
        target.cancelled_at = new Date().toISOString();
        target.cancelled_by = admin ? "admin" : "client";
      }
    }
    result = db.appointments
      .filter((a: RecordData) => admin || a.status !== "cancelled")
      .map((a: RecordData) => ({
      ...a,
      ...Object.fromEntries(
        Object.entries(
          db.slots.find((s: RecordData) => s.id === a.slot_id),
        ).filter(([k]) => k !== "id"),
      ),
      name: db.users.find((u: RecordData) => u.id === a.user_id)?.name,
    }));
  } else if (type === "assessment") {
    if (method === "PUT" && body) {
      try {
        localStorage.setItem("chatheal_client_assessment_client", JSON.stringify(body));
      } catch {}
      result = body;
    } else {
      try {
        const raw = localStorage.getItem("chatheal_client_assessment_client");
        result = raw ? JSON.parse(raw) : null;
      } catch {
        result = null;
      }
    }
  } else if (type === "live-sessions") {
    if (action === "join") {
      const s = db.live.find((x: RecordData) => x.id === id);
      const room = s?.room || "chatheal-live-" + (id || "room");
      result = {
        url: s?.meeting_url || "https://meet.jit.si/" + room,
        external: !!s?.meeting_url,
      };
    } else {
      if (method === "POST") db.live.push({ ...body, id: newId() });
      result = db.live;
    }
  }
  localStorage.setItem(key, JSON.stringify(db));
  return result;
}

export function resolveMediaUrl(url?: string): string {
  const clean = String(url || "").trim();
  if (!clean) return "";
  if (clean.startsWith("/api/uploads/")) {
    if (
      typeof window !== "undefined" &&
      window.location.hostname.endsWith(".pages.dev")
    ) {
      return clean;
    }
    return apiBase().replace(/\/api$/, "") + clean;
  }
  return clean;
}

export function assessmentStorageKey(userId?: string | null): string {
  return userId
    ? `chatheal_client_assessment_${userId}`
    : "chatheal_client_assessment_draft";
}

export function clearLegacyAssessmentCache(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("chatheal_client_assessment");
  } catch {}
}

export async function loadUserAssessment(
  userId?: string | null,
  demo = false,
): Promise<RecordData | null> {
  if (typeof window === "undefined") return null;
  clearLegacyAssessmentCache();
  if (!userId) return null;

  const storageKey = assessmentStorageKey(userId);
  try {
    const remote = await api("/assessment", "GET", undefined, demo, false);
    if (remote && typeof remote === "object") {
      try {
        localStorage.setItem(storageKey, JSON.stringify(remote));
      } catch {}
      return remote;
    }
    if (!demo) {
      try {
        localStorage.removeItem(storageKey);
      } catch {}
    }
    return null;
  } catch {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }
}
