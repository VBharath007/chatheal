"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, Sparkles, CalendarDays, Utensils, ClipboardCheck, MessageSquare, Video, Scale } from "lucide-react";
import { api } from "@/lib/api";

export type ClientNotification = {
  id: string;
  scope: "all" | "client";
  type: "coach_message" | "diet_plan" | "coach_leave" | "appointment" | "assessment" | "live_session" | "weight_reminder";
  title: string;
  message: string;
  created_at: string;
  unread: boolean;
};

function typeIcon(type: ClientNotification["type"]) {
  if (type === "diet_plan") return <Utensils size={14} />;
  if (type === "coach_leave" || type === "appointment") return <CalendarDays size={14} />;
  if (type === "assessment") return <ClipboardCheck size={14} />;
  if (type === "live_session") return <Video size={14} />;
  if (type === "weight_reminder") return <Scale size={14} />;
  return <MessageSquare size={14} />;
}

function formatWhen(iso: string) {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  return new Date(ms).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function NotificationBell({ demo = false }: { demo?: boolean }) {
  const [items, setItems] = useState<ClientNotification[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  async function load() {
    if (demo) return;
    try {
      const list = await api("/notifications");
      if (Array.isArray(list)) setItems(list);
    } catch {}
  }

  useEffect(() => {
    void load();
    if (demo) return;
    const onRefresh = () => void load();
    window.addEventListener("chatheal-notifications-refresh", onRefresh);
    const timer = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        void load();
      }
    }, 30000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("chatheal-notifications-refresh", onRefresh);
    };
  }, [demo]);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const unreadCount = items.filter((n) => n.unread).length;

  async function markOneRead(id: string) {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, unread: false } : x)));
    if (demo) return;
    try {
      await api(`/notifications/${encodeURIComponent(id)}/read`, "POST", {});
    } catch {}
  }

  async function markAllRead() {
    if (!unreadCount) return;
    setBusy(true);
    setItems((prev) => prev.map((x) => ({ ...x, unread: false })));
    try {
      if (!demo) await api("/notifications/read-all", "POST", {});
    } catch {
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={wrapRef} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void load();
        }}
        aria-label={`Notifications (${unreadCount} unread)`}
        title="Coach notifications"
        style={{
          position: "relative",
          width: "36px",
          height: "36px",
          borderRadius: "999px",
          border: "1px solid #d5e5dd",
          background: open ? "#ecfdf5" : "#ffffff",
          color: "#0f4c3a",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transition: "all 0.16s ease",
        }}
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: "-4px",
              right: "-4px",
              minWidth: "18px",
              height: "18px",
              padding: "0 5px",
              borderRadius: "999px",
              background: "#dc2626",
              color: "#ffffff",
              fontSize: "10.5px",
              fontWeight: 800,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              border: "2px solid #ffffff",
            }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          style={{
            position: "absolute",
            top: "44px",
            right: 0,
            width: "min(370px, 90vw)",
            maxHeight: "460px",
            background: "#ffffff",
            borderRadius: "18px",
            border: "1px solid #d1e7dd",
            boxShadow: "0 20px 48px rgba(15, 23, 42, 0.18)",
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "14px 16px",
              borderBottom: "1px solid #e2e8f0",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              background: "linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
              <Sparkles size={15} style={{ color: "#0d7261" }} />
              <strong style={{ fontSize: "14px", color: "#0f2a24" }}>
                Notifications
              </strong>
              {unreadCount > 0 && (
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    padding: "2px 8px",
                    borderRadius: "999px",
                    background: "#d1fae5",
                    color: "#065f46",
                  }}
                >
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void markAllRead()}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#0d7261",
                  fontSize: "12px",
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div style={{ overflowY: "auto", padding: "10px", display: "flex", flexDirection: "column", gap: "8px" }}>
            {!items.length ? (
              <div style={{ padding: "28px 16px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>
                No notifications yet. Messages and updates from your coach will appear here.
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    if (n.unread) void markOneRead(n.id);
                  }}
                  style={{
                    textAlign: "left",
                    width: "100%",
                    padding: "11px 12px",
                    borderRadius: "12px",
                    border: n.unread ? "1px solid #86efac" : "1px solid #e2e8f0",
                    background: n.unread ? "#f0fdf4" : "#ffffff",
                    cursor: "pointer",
                    display: "flex",
                    flexDirection: "column",
                    gap: "5px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "5px",
                        fontSize: "10.5px",
                        fontWeight: 800,
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        color: n.scope === "all" ? "#b45309" : "#0f766e",
                        background: n.scope === "all" ? "#fef3c7" : "#ccfbf1",
                        padding: "2px 8px",
                        borderRadius: "999px",
                      }}
                    >
                      {typeIcon(n.type)}
                      {n.scope === "all" ? "All Clients" : "Personal"}
                    </span>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      {formatWhen(n.created_at)}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {n.unread && (
                      <span
                        style={{
                          width: "7px",
                          height: "7px",
                          borderRadius: "999px",
                          background: "#059669",
                          flexShrink: 0,
                        }}
                      />
                    )}
                    <strong style={{ fontSize: "13px", color: "#0f2a24" }}>
                      {n.title}
                    </strong>
                  </div>
                  <p style={{ margin: 0, fontSize: "12.5px", color: "#334155", lineHeight: 1.45 }}>
                    {n.message}
                  </p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
