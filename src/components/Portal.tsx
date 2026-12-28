"use client";

import Link from "next/link";
import NotificationBell from "./NotificationBell";
import {
  Field,
  Modal } from "./ui";

import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Check,
  ChevronRight,
  Clock,
  Flame,
  Heart,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  Play,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
  Utensils,
  Video,
  X,
  Trash2,
  Sun,
  CheckCircle2,
  ClipboardCheck,
} from "lucide-react";
import { api, clearLegacyAssessmentCache, demoUser, resolveMediaUrl } from "@/lib/api";
import ClientAuthScreen from "./screens/ClientAuthScreen";
import LogMealModal from "./screens/LogMealModal";
import LiveMeetingRoom from "./LiveMeetingRoom";
import HorizonPageLoader from "./HorizonPageLoader";
const imageHero = "/images/hero.jpg";
const fmt = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
const number = (n: number) => Math.round(n || 0).toLocaleString("en-IN");
const userNav = [
  ["Overview", "/wellness", LayoutDashboard],
  ["Health Assessment", "/health-assessment", ClipboardCheck],
  ["My diet plan", "/diet", Utensils],
  ["Discover", "/discover", BookOpen],
  ["Appointments", "/appointments", CalendarDays],
  ["Live sessions", "/sessions", Video],
  ["My progress", "/progress", TrendingUp],
] as const;
const adminNav = [
  ["Overview", "/wellness", LayoutDashboard],
  ["Clients", "/clients", Users],
  ["Content library", "/discover", BookOpen],
  ["Appointments", "/appointments", CalendarDays],
  ["Live sessions", "/sessions", Video],
  ["Nutrition insights", "/progress", Activity],
] as const;
import { usePortalState } from "./portal-state";
import { PortalContext } from "./portal-context";
import {
  motion,
  AnimatePresence,
  AnimatedButton,
  AnimatedToast,
  FadeUp,
} from "./motion";
export default function Portal({
  admin = false,
  children,
}: {
  admin?: boolean;
  children: React.ReactNode;
}) {
  const state = usePortalState(admin);
  const {
    path,
    router,
    section,
    user,
    setUser,
    demo,
    setDemo,
    ready,
    setReady,
    menu,
    setMenu,
    loading,
    setLoading,
    busy,
    setBusy,
    error,
    setError,
    notice,
    setNotice,
    content,
    setContent,
    logs,
    setLogs,
    progress,
    setProgress,
    appointments,
    setAppointments,
    slots,
    setSlots,
    sessions,
    setSessions,
    clients,
    setClients,
    foods,
    setFoods,
    date,
    setDate,
    target,
    setTarget,
    search,
    setSearch,
    category,
    setCategory,
    modal,
    setModal,
    selected,
    setSelected,
    form,
    setForm,
    foodSearch,
    setFoodSearch,
    foodSource,
    setFoodSource,
    saved,
    setSaved,
    onlySaved,
    setOnlySaved,
    joinUrl,
    setJoinUrl,
    key,
    call,
    refresh,
    mutate,
    open,
    toggleSaved,
    update,
    total,
    goal,
    nutrients,
    filtered,
    nav,
    cards,
  } = state;
  const handleSignOut = async () => {
    if (!demo) await call("/auth/logout", "POST").catch(() => {});
    sessionStorage.removeItem(key);
    clearLegacyAssessmentCache();
    setForm({});
    setUser(null);
    setDemo(false);
    router.push("/");
  };
  if (!ready)
    return (
      <HorizonPageLoader
        eyebrow="Chat Heal · Member Portal"
        label="Making space for your wellbeing…"
      />
    );
  if (!user) {
    return (
      <ClientAuthScreen
        admin={admin}
        form={form}
        update={update}
        busy={busy}
        setBusy={setBusy}
        error={error}
        setError={setError}
        sessionKey={key}
        setDemo={setDemo}
        setUser={setUser}
      />
    );
  }
  return (
    <PortalContext.Provider value={{ ...state, user }}>
      <div className="app-shell gl-portal">
        <aside className={"sidebar " + (menu ? "open" : "")}>
          <div
            className="sidebar-brand-row"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "12px",
              minHeight: "56px",
            }}
          >
            <Link
              className="brand"
              href="/"
              aria-label="ChatHeal Member Portal"
              onClick={() => setMenu(false)}
              style={{ display: "inline-flex", alignItems: "center", background: "transparent", padding: 0 }}
            >
              <img src="/logo.png" alt="ChatHeal" className="sidebar-logo" />
            </Link>
            <button
              className="icon-btn mobile-close"
              aria-label="Close navigation menu"
              onClick={() => setMenu(false)}
            >
              <X size={20} />
            </button>
          </div>
          <div className="workspace-label">
            <span>YOUR WELLNESS SPACE</span>
            <span className="status-dot" title="Connected" />
          </div>
          <nav aria-label="Main navigation">
            {nav.map(([label, url, Icon]) => {
              const isActive = path === url;
              let badge: React.ReactNode = null;
              if (label === "Live sessions") {
                badge = <span className="nav-dot" title="Telehealth Live" />;
              }
              return (
                <Link
                  href={url}
                  key={url}
                  className={isActive ? "active" : ""}
                  onClick={() => setMenu(false)}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {badge}
                </Link>
              );
            })}
          </nav>
          <div className="sidebar-bottom">
            <div className="care-card">
              <span className="care-icon">
                <Leaf size={18} />
              </span>
              <h3>Better, together.</h3>
              <p>Your wellness coach is ready for your next check-in.</p>
              <Link href="/appointments" onClick={() => setMenu(false)}>
                Meet your coach
                <ArrowUpRight size={14} />
              </Link>
            </div>
            <Link
              className={
                "settings-link " + (section === "settings" ? "active" : "")
              }
              href="/settings"
              onClick={() => setMenu(false)}
            >
              <Settings size={17} />
              Account Settings
            </Link>
            <button
              className="profile"
              title="Click to sign out"
              onClick={handleSignOut}
            >
              <span className="avatar" style={{ overflow: "hidden" }}>
                {user.avatar ? (
                  <img
                    src={resolveMediaUrl(user.avatar)}
                    alt={user.name}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: "inherit",
                      display: "block",
                    }}
                  />
                ) : (
                  user.name.slice(0, 1)
                )}
              </span>
              <span>
                <b>{user.name}</b>
                <small>Personal Wellness Journey</small>
              </span>
              <LogOut
                size={16}
                style={{ color: "var(--muted)", marginLeft: "auto" }}
              />
            </button>
          </div>
        </aside>
        <AnimatePresence>
          {menu && (
            <motion.button
              className="mobile-scrim"
              aria-label="Close menu"
              onClick={() => setMenu(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            />
          )}
        </AnimatePresence>
        <div className="main-shell">
          <header className="topbar">
            <div className="breadcrumb">
              <button
                className="icon-btn mobile-toggle"
                aria-label="Open menu"
                onClick={() => setMenu(true)}
              >
                <Menu size={18} />
              </button>
              <img src="/logo.png" alt="ChatHeal" className="topbar-logo" />
              <b>{nav.find((n) => n[1] === path)?.[0] || "Settings"}</b>
            </div>
            <div className="topbar-right">
              <NotificationBell demo={demo} />
              <div className="ch-member-tools">
                <Link href="/settings" title="Account settings">
                  <Settings size={14} />
                  <span>Account</span>
                </Link>
                <button
                  title="Sign out"
                  onClick={handleSignOut}
                >
                  <LogOut size={14} />
                  <span>Sign out</span>
                </button>
              </div>
              <span className="today">
                <Sun size={15} style={{ color: "var(--accent-amber)" }} />
                {new Date().toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
              <span className="top-sync-pill" title="Cloud sync active">
                <span className="status-dot" />
                <span className="top-status">Sync Active</span>
              </span>
              <span className="avatar small" title={user.name} style={{ overflow: "hidden" }}>
                {user.avatar ? (
                  <img
                    src={resolveMediaUrl(user.avatar)}
                    alt={user.name}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      borderRadius: "inherit",
                      display: "block",
                    }}
                  />
                ) : (
                  user.name.slice(0, 1)
                )}
              </span>
            </div>
          </header>
          <main>
            <AnimatePresence>
              {error && (
                <motion.div
                  className="error"
                  role="alert"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                >
                  <span>{error}</span>
                  <button onClick={() => setError("")} aria-label="Dismiss error">
                    <X size={16} />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
            <AnimatedToast visible={!!notice}>
              <div className="toast" role="status">
                <CheckCircle2 size={18} />
                <span>{notice}</span>
              </div>
            </AnimatedToast>
            <FadeUp key={section} className="page-heading">
              <div>
                <span className="eyebrow">
                  {section === "overview"
                    ? "WELCOME BACK"
                    : section === "health-assessment"
                      ? "MY HEALTH PROFILE"
                      : section === "diary"
                        ? "FOOD DIARY"
                        : section === "discover"
                          ? "RECIPES & GUIDES"
                          : section === "appointments"
                            ? "APPOINTMENTS"
                            : section === "sessions"
                              ? "VIDEO SESSIONS"
                              : section === "progress"
                                ? "YOUR PROGRESS"
                                : "SETTINGS"}
                </span>
                <h1>
                  {section === "overview"
                    ? `Feeling good starts here, ${user.name.split(" ")[0]}.`
                    : (
                      {
                        "health-assessment": "Your Health & Diet Profile",
                        diary: "Track your daily meals.",
                        discover: "Simple recipes & healthy habits.",
                        appointments: "Book a call with your coach.",
                        sessions: "Join your live video session.",
                        progress: "Look how far you have come.",
                        diet: "Your daily diet plan.",
                        settings: "Account & security settings.",
                      } as Record<string, string>
                    )[section] || "Page not found"}
                </h1>
                <p>
                  {section === "overview"
                    ? "Simple meals, daily water tracking, and personal coaching support in one place."
                    : (
                      {
                        "health-assessment":
                          "Your body measurements, sleep routine, health history, and food choices reviewed with Dietitian Sujitha C.",
                        diary:
                          "Log what you eat each day and keep track of your calories and nutrition.",
                        discover:
                          "Explore healthy home recipes, simple exercises, and relaxing daily tips.",
                        appointments:
                          "Book a 1-on-1 video call with your coach at a time that suits you.",
                        sessions:
                          "Join your private video call room for your session with Coach Sujitha.",
                        progress:
                          "See your weekly food logs, calorie balance, and healthy habits.",
                        settings:
                          "Update your profile name, password, and account preferences.",
                      } as Record<string, string>
                    )[section] || "Your health journey, step by step."}
                </p>
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                {section === "appointments" && (
                  <AnimatedButton
                    className="btn primary"
                    onClick={() => {
                      const firstSlot = slots[0];
                      if (firstSlot) {
                        open("booking", {
                          slot_id: firstSlot.id,
                          note: "",
                          starts_at: firstSlot.starts_at,
                        });
                      } else {
                        setNotice("Checking for upcoming slots…");
                      }
                    }}
                  >
                    <Plus size={16} />
                    Book Next Slot
                  </AnimatedButton>
                )}
              </div>
              {loading && <span className="loading-dot" aria-label="Loading" />}
            </FadeUp>
            {children}

            <footer>
              <span className="footer-brand">
                ChatHeal<span> / </span>Your Wellness Companion
              </span>
              <span>
                Small steps. A healthier, happier you.
                <Leaf size={14} style={{ color: "var(--primary)" }} />
              </span>
            </footer>
          </main>
        </div>
        {/* Rich AI Photo Snap & Nutrition Logger Modal */}
        <LogMealModal
          isOpen={modal === "food"}
          onClose={() => setModal("")}
          foods={foods}
          form={form}
          update={update}
          date={date}
          mutate={mutate}
          busy={busy}
          foodSearch={foodSearch}
          onFoodSearchChange={setFoodSearch}
        />

        {modal && modal !== "food" && modal !== "join" && (
          <Modal
            title={
              (
                {
                  detail: selected?.title,
                  content: selected
                    ? "Edit resource"
                    : "Create a little inspiration",
                  client: "Welcome a new client",
                  clientEdit: "Client care settings",
                  booking: "Your next small step",
                  reschedule: "Find a better time",
                  cancel: "Cancel this appointment?",
                  slot: "Make time for your clients",
                  live: "Schedule a personal session",
                  join: "Your live session",
                } as Record<string, string>
              )[modal] || "Details"
            }
            close={() => setModal("")}
          >
            {error && (
              <div className="error" role="alert">
                {error}
              </div>
            )}
            {modal === "detail" && selected && (
              <div className="detail">
                <img src={resolveMediaUrl(selected.image)} alt={selected.title} />
                <div className="chips">
                  <span className="pill pill-category">
                    <Leaf size={12} />
                    {selected.category}
                  </span>
                  <span className="pill pill-duration">
                    <Clock size={12} />
                    {selected.category === "Recipe"
                      ? `Preparation time: ${selected.duration} min`
                      : `${selected.duration} minutes`}
                  </span>
                  {selected.category === "Recipe" ? (
                    !!selected.calories && (
                      <span className="pill pill-calories">
                        <Flame size={12} />
                        ~{selected.calories} kcal / serving
                      </span>
                    )
                  ) : (
                    <span className="pill">
                      {selected.ritual_label || "Mind & Body Ritual"}
                    </span>
                  )}
                </div>
                <p>{selected.description}</p>
                {selected.video_url ? (
                  <video
                    src={resolveMediaUrl(selected.video_url)}
                    controls
                    preload="metadata"
                    className="video-player"
                  />
                ) : (
                  <div className="video-placeholder">
                    <div className="video-placeholder-icon">
                      <Play size={18} fill="currentColor" />
                    </div>
                    <div>
                      <strong>Video Demonstration</strong>
                      <p>
                        Video will be available when your coach adds a supported
                        MP4/WebM link.
                      </p>
                    </div>
                  </div>
                )}
                {selected.ingredients && (
                  <div className="detail-section">
                    <h3>What you’ll need</h3>
                    <ul>
                      {selected.ingredients
                        .split("\n")
                        .filter(Boolean)
                        .map((x: string, i: number) => (
                          <li key={i}>{x}</li>
                        ))}
                    </ul>
                  </div>
                )}
                {selected.instructions && (
                  <div className="detail-section">
                    <h3>
                      {selected.category === "Recipe"
                        ? "Let’s make it"
                        : "Try this today"}
                    </h3>
                    <ol>
                      {selected.instructions
                        .split("\n")
                        .filter(Boolean)
                        .map((x: string, i: number) => (
                          <li key={i}>{x}</li>
                        ))}
                    </ol>
                  </div>
                )}
                <button
                  className={`btn primary save-collection-btn ${
                    saved.includes(selected.id) ? "is-saved" : ""
                  }`}
                  onClick={() => toggleSaved(selected.id)}
                >
                  <Heart
                    size={16}
                    fill={saved.includes(selected.id) ? "currentColor" : "none"}
                  />
                  <span>
                    {saved.includes(selected.id)
                      ? "Saved to your collection"
                      : "Save for later"}
                  </span>
                </button>
              </div>
            )}
            {[
              "client",
              "clientEdit",
              "content",
              "slot",
              "live",
              "booking",
              "reschedule",
            ].includes(modal) && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    let endpoint = "",
                      method = "POST",
                      body = { ...form };
                    if (modal === "client") endpoint = "/clients";
                    if (modal === "clientEdit") {
                      endpoint = "/clients/" + selected!.id;
                      method = "PATCH";
                      body = { goal: form.goal, active: form.active };
                    }
                    if (modal === "content") {
                      endpoint = "/content" + (selected ? "/" + selected.id : "");
                      method = selected ? "PUT" : "POST";
                    }
                    if (modal === "slot" || modal === "live") {
                      endpoint = modal === "slot" ? "/slots" : "/live-sessions";
                      body.starts_at = new Date(form.starts_at).toISOString();
                    }
                    if (modal === "booking") endpoint = "/appointments";
                    if (modal === "reschedule") {
                      endpoint = "/appointments/" + selected!.id;
                      method = "PATCH";
                    }
                    mutate(endpoint, method, body);
                  }}
                >
                  {modal === "client" && (
                    <>
                      <Field label="Full name">
                        <input
                          required
                          minLength={2}
                          onChange={(e) => update("name", e.target.value)}
                        />
                      </Field>
                      <Field label="Email address">
                        <input
                          type="email"
                          required
                          onChange={(e) => update("email", e.target.value)}
                        />
                      </Field>
                      <Field label="Initial password (12+ characters)">
                        <input
                          type="password"
                          required
                          minLength={12}
                          onChange={(e) => update("password", e.target.value)}
                        />
                      </Field>
                    </>
                  )}
                  {["client", "clientEdit"].includes(modal) && (
                    <Field label="Coach-approved calorie goal (kcal / day)">
                      <input
                        type="number"
                        min={800}
                        max={6000}
                        value={form.goal || 2000}
                        onChange={(e) => update("goal", Number(e.target.value))}
                      />
                    </Field>
                  )}
                  {modal === "clientEdit" && (
                    <Field label="Account status">
                      <select
                        value={form.active}
                        onChange={(e) => update("active", Number(e.target.value))}
                      >
                        <option value={1}>Active</option>
                        <option value={0}>Paused — revoke login access</option>
                      </select>
                    </Field>
                  )}
                  {modal === "content" && (
                    <>
                      <Field label="Title">
                        <input
                          required
                          minLength={3}
                          value={form.title || ""}
                          onChange={(e) => update("title", e.target.value)}
                        />
                      </Field>
                      <div className="form-grid">
                        <Field label="Category">
                          <select
                            value={form.category}
                            onChange={(e) => update("category", e.target.value)}
                          >
                            {[
                              "Recipe",
                              "Wellness",
                              "Movement",
                              "Mindfulness",
                            ].map((c) => (
                              <option key={c}>{c}</option>
                            ))}
                          </select>
                        </Field>
                        <Field label="Duration (minutes)">
                          <input
                            type="number"
                            required
                            min={1}
                            max={300}
                            value={form.duration}
                            onChange={(e) =>
                              update("duration", Number(e.target.value))
                            }
                          />
                        </Field>
                      </div>
                      <Field label="Description">
                        <textarea
                          required
                          minLength={5}
                          value={form.description || ""}
                          onChange={(e) => update("description", e.target.value)}
                        />
                      </Field>
                      <Field label="Cover image URL (HTTPS)">
                        <input
                          type="url"
                          required
                          value={form.image || ""}
                          onChange={(e) => update("image", e.target.value)}
                        />
                      </Field>
                      <Field label="Video URL (direct HTTPS MP4 / WebM)">
                        <input
                          type="url"
                          value={form.video_url || ""}
                          onChange={(e) => update("video_url", e.target.value)}
                        />
                      </Field>
                      {form.category === "Recipe" && (
                        <>
                          <Field label="Ingredients (one per line)">
                            <textarea
                              value={form.ingredients || ""}
                              onChange={(e) =>
                                update("ingredients", e.target.value)
                              }
                            />
                          </Field>
                          <Field label="Calories per serving (estimate)">
                            <input
                              type="number"
                              min={0}
                              max={5000}
                              value={form.calories || 0}
                              onChange={(e) =>
                                update("calories", Number(e.target.value))
                              }
                            />
                          </Field>
                        </>
                      )}
                      <Field label="Instructions (one step per line)">
                        <textarea
                          value={form.instructions || ""}
                          onChange={(e) => update("instructions", e.target.value)}
                        />
                      </Field>
                      <Field label="Visibility">
                        <select
                          value={form.published}
                          onChange={(e) =>
                            update("published", Number(e.target.value))
                          }
                        >
                          <option value={1}>Published</option>
                          <option value={0}>Draft</option>
                        </select>
                      </Field>
                    </>
                  )}
                  {modal === "live" && (
                    <>
                      <Field label="Session title">
                        <input
                          required
                          minLength={3}
                          onChange={(e) => update("title", e.target.value)}
                        />
                      </Field>
                      <Field label="Client">
                        <select
                          required
                          value={form.client_id || ""}
                          onChange={(e) => update("client_id", e.target.value)}
                        >
                          <option value="">Choose client</option>
                          {clients
                            .filter((c) => c.active)
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                        </select>
                      </Field>
                    </>
                  )}
                  {["slot", "live"].includes(modal) && (
                    <>
                      <Field label="Start time (your local timezone)">
                        <input
                          type="datetime-local"
                          required
                          onChange={(e) => update("starts_at", e.target.value)}
                        />
                      </Field>
                      <Field label="Duration (minutes)">
                        <input
                          type="number"
                          required
                          min={15}
                          max={120}
                          value={form.minutes}
                          onChange={(e) =>
                            update("minutes", Number(e.target.value))
                          }
                        />
                      </Field>
                    </>
                  )}
                  {["booking", "reschedule"].includes(modal) && (
                    <div style={{ marginBottom: "14px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "8px",
                          marginBottom: "8px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: "12px",
                            fontWeight: 700,
                            color: "var(--ink)",
                          }}
                        >
                          {modal === "reschedule"
                            ? "Choose a new available time"
                            : "Select an available time"}
                        </span>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: 700,
                            color: "#065f46",
                            background: "#e6f6f1",
                            border: "1px solid #bbf7d0",
                            padding: "2px 9px",
                            borderRadius: "999px",
                          }}
                        >
                          {slots.length} {slots.length === 1 ? "Slot" : "Slots"} Available
                        </span>
                      </div>

                      {slots.length > 0 ? (
                        <div
                          style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))",
                            gap: "8px",
                            maxHeight: "220px",
                            overflowY: "auto",
                            padding: "2px",
                          }}
                        >
                          {slots.map((s) => {
                            const selectedSlot = form.slot_id === s.id;
                            const dt = new Date(s.starts_at);
                            const dateLabel = dt.toLocaleDateString("en-IN", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                            });
                            const timeLabel = dt.toLocaleTimeString("en-IN", {
                              hour: "numeric",
                              minute: "2-digit",
                            });
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() =>
                                  setForm((prev) => ({
                                    ...prev,
                                    slot_id: s.id,
                                    starts_at: s.starts_at,
                                  }))
                                }
                                style={{
                                  textAlign: "left",
                                  padding: "10px 12px",
                                  borderRadius: "12px",
                                  border: selectedSlot
                                    ? "1.5px solid #0d7261"
                                    : "1px solid #d7e5dd",
                                  background: selectedSlot ? "#ecfdf5" : "#ffffff",
                                  cursor: "pointer",
                                  display: "grid",
                                  gap: "3px",
                                  transition: "all 0.15s ease",
                                  boxShadow: selectedSlot
                                    ? "0 4px 12px rgba(13, 114, 97, 0.14)"
                                    : "none",
                                }}
                              >
                                <div
                                  style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: "6px",
                                    fontSize: "11.5px",
                                    color: "#475569",
                                    fontWeight: 600,
                                  }}
                                >
                                  <span>{dateLabel}</span>
                                  {selectedSlot && (
                                    <CheckCircle2
                                      size={14}
                                      style={{ color: "#0d7261", flexShrink: 0 }}
                                    />
                                  )}
                                </div>
                                <strong
                                  style={{
                                    fontSize: "14px",
                                    color: selectedSlot ? "#065f46" : "#16302b",
                                  }}
                                >
                                  {timeLabel}
                                </strong>
                                <span
                                  style={{
                                    fontSize: "10.5px",
                                    color: "#64748b",
                                    fontWeight: 600,
                                  }}
                                >
                                  {s.minutes || 30} min check-in
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        form.starts_at && (
                          <p className="booking-confirm">
                            <CalendarDays />
                            {fmt(form.starts_at)}
                          </p>
                        )
                      )}

                      {form.starts_at && slots.length > 0 && (
                        <div
                          className="booking-confirm"
                          style={{ marginTop: "10px", marginBottom: 0 }}
                        >
                          <CalendarDays />
                          <span>Selected: {fmt(form.starts_at)}</span>
                        </div>
                      )}
                    </div>
                  )}
                  {["booking", "reschedule"].includes(modal) && (
                    <Field label="Anything you’d like to discuss? (optional)">
                      <textarea
                        maxLength={1000}
                        value={form.note || ""}
                        onChange={(e) => update("note", e.target.value)}
                        placeholder="Your goals, questions, or a small win…"
                      />
                    </Field>
                  )}
                  <button className="btn primary wide" disabled={busy}>
                    {busy
                      ? "Saving…"
                      : modal === "booking"
                        ? "Confirm appointment"
                        : "Save changes"}
                    <Check size={16} />
                  </button>
                  {modal === "content" && selected && (
                    <button
                      type="button"
                      className="btn danger wide"
                      onClick={() => {
                        setModal("deleteContent");
                      }}
                    >
                      Delete resource
                      <Trash2 size={15} />
                    </button>
                  )}
                </form>
              )}
            {modal === "deleteContent" && (
              <>
                <p>This resource will be removed from the library.</p>
                <button
                  className="btn primary"
                  disabled={busy}
                  onClick={() => mutate("/content/" + selected!.id, "DELETE")}
                >
                  Delete resource
                </button>
              </>
            )}
            {modal === "cancel" && selected && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const reason = String(form.cancelReason || "").trim();
                  if (reason.length < 3) {
                    setError("Please enter a brief reason for cancelling (at least 3 characters).");
                    return;
                  }
                  mutate("/appointments/" + selected.id, "DELETE", { reason });
                }}
              >
                <p style={{ fontSize: "14px", color: "var(--muted)", marginBottom: "14px" }}>
                  Releasing slot on <strong style={{ color: "var(--ink)" }}>{fmt(selected.starts_at)}</strong>. Please let your coach know why you need to cancel:
                </p>

                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "12px" }}>
                  {[
                    "Schedule conflict",
                    "Travel / out of station",
                    "Feeling unwell",
                    "Personal emergency",
                    "Need another time slot",
                  ].map((chip) => {
                    const active = form.cancelReason === chip;
                    return (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => update("cancelReason", chip)}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "999px",
                          fontSize: "12px",
                          fontWeight: 600,
                          cursor: "pointer",
                          border: active ? "1.5px solid #0d7261" : "1px solid #cbd5e1",
                          background: active ? "#ecfdf5" : "#ffffff",
                          color: active ? "#065f46" : "#334155",
                        }}
                      >
                        {chip}
                      </button>
                    );
                  })}
                </div>

                <Field label="Cancellation reason *" hint="Shared privately with Coach Sujitha">
                  <textarea
                    required
                    minLength={3}
                    maxLength={500}
                    rows={3}
                    value={form.cancelReason || ""}
                    onChange={(e) => update("cancelReason", e.target.value)}
                    placeholder="Tell your coach why you're cancelling…"
                  />
                </Field>

                <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "8px" }}>
                  <button
                    type="button"
                    className="btn secondary"
                    onClick={() => setModal("")}
                  >
                    Keep appointment
                  </button>
                  <button
                    type="submit"
                    className="btn danger"
                    disabled={busy || String(form.cancelReason || "").trim().length < 3}
                  >
                    {busy ? "Cancelling…" : "Confirm Cancellation"}
                  </button>
                </div>
              </form>
            )}
          </Modal>
        )}
        {modal === "join" && (
          <LiveMeetingRoom
            session={selected}
            userName={user.name}
            isAdmin={admin}
            onLeave={() => setModal("")}
          />
        )}
      </div>
    </PortalContext.Provider>
  );
}
