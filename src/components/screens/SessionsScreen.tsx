"use client";

import Link from "next/link";
import {
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  ExternalLink,
  Mic,
  ShieldCheck,
  Video,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  PageTransition,
  FadeUp,
  StaggerWrap,
  StaggerItem,
  AnimatedButton,
  motion,
} from "../motion";

import { usePortal } from "../portal-context";
import { Empty } from "../ui";

const fmt = (s: string) =>
  new Date(s).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

const formatCountdown = (ms: number) => {
  if (ms <= 0) return "Opening now";
  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (days > 0) return `${days}d ${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
  return `${mins}m ${secs}s`;
};

export default function SessionsScreen() {
  const { admin, section, setError, sessions, setModal, setJoinUrl, call, open } =
    usePortal();
  const [copiedId, setCopiedId] = useState("");
  const [highlightedId, setHighlightedId] = useState("");
  const [joinNotice, setJoinNotice] = useState<{
    session: any;
    message: string;
  } | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!joinNotice) return;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setJoinNotice(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearInterval(id);
      window.removeEventListener("keydown", onKey);
    };
  }, [joinNotice]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const sid = params.get("session");
    const matched = sid ? sessions.find((x) => x.id === sid) : undefined;
    if (!sid || !matched) return;
    setHighlightedId(sid);
    call("/live-sessions/" + sid + "/join")
      .then((result) => {
        if (result.external) {
          window.open(result.url, "_blank", "noopener,noreferrer");
        } else {
          setJoinUrl(result.url);
          open("join", matched);
        }
      })
      .catch((e) => {
        setError("");
        setJoinNotice({ session: matched, message: (e as Error).message });
      });
  }, [sessions.length]);

  return (
    <>
      {section === "sessions" && (
        <PageTransition>
          <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
            {/* Member Telehealth Banner */}
            <FadeUp className="session-banner">
              <motion.span
                className="video-symbol"
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              >
                <Video size={36} />
              </motion.span>
              <div>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "7px",
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "var(--primary)",
                    marginBottom: "8px",
                  }}
                >
                  <motion.span
                    animate={{ scale: [1, 1.35, 1], opacity: [1, 0.7, 1] }}
                    transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
                    style={{
                      width: "8px",
                      height: "8px",
                      borderRadius: "50%",
                      background: "#10b981",
                      boxShadow: "0 0 0 3px rgba(16, 185, 129, 0.2)",
                      display: "inline-block",
                    }}
                  />
                  ONE-TO-ONE COACHING CLINIC
                </div>
                <h2>A Real Conversation. A Fresh Perspective.</h2>
                <p>Personal video conversations with your wellness coach.</p>
              </div>
            </FadeUp>

            {/* Diagnostics & Trust Strip */}
            <FadeUp delay={0.1}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "14px",
                  padding: "14px 22px",
                  background: "#ffffff",
                  border: "1px solid var(--line)",
                  borderRadius: "var(--radius-md)",
                  boxShadow: "var(--shadow-xs)",
                  fontSize: "12px",
                  color: "var(--muted)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "18px",
                    flexWrap: "wrap",
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      color: "#059669",
                      fontWeight: 600,
                    }}
                  >
                    <CheckCircle2 size={15} /> Browser Video & Mic Ready
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <Camera size={14} /> 1080p HD Video
                  </span>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                    }}
                  >
                    <ShieldCheck size={14} style={{ color: "var(--primary)" }} />{" "}
                    End-to-End Encrypted Session
                  </span>
                </div>
                <span style={{ fontSize: "11px", fontWeight: 500 }}>
                  No extra apps required • Works directly in your browser
                </span>
              </div>
            </FadeUp>

            {/* Sessions Grid */}
            <StaggerWrap className="content-grid">
              {sessions.map((s) => (
                <StaggerItem key={s.id}>
                  <motion.section
                    className="panel live-card"
                    whileHover={{
                      y: -4,
                      boxShadow: "0 20px 40px -8px rgba(13,114,97,0.18)",
                    }}
                  >
                    <div
                      className="section-heading"
                      style={{ marginBottom: "12px" }}
                    >
                      <span
                        className="pill"
                        style={{ fontWeight: 700, fontSize: "10px" }}
                      >
                        {s.category_name ? s.category_name.toUpperCase() : "PERSONAL SESSION"}
                      </span>
                      <div
                        style={{
                          width: "32px",
                          height: "32px",
                          borderRadius: "8px",
                          background: "var(--primary-light)",
                          color: "var(--primary)",
                          display: "grid",
                          placeItems: "center",
                        }}
                      >
                        <Video size={16} />
                      </div>
                    </div>

                    <h2
                      style={{
                        fontSize: "18px",
                        color: "var(--ink)",
                        margin: "8px 0",
                      }}
                    >
                      {s.title}
                    </h2>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        color: "var(--primary)",
                        fontWeight: 600,
                        fontSize: "13px",
                        margin: "4px 0 10px",
                      }}
                    >
                      <CalendarDays size={15} />
                      <span>{fmt(s.starts_at)}</span>
                    </div>

                    <p
                      className="muted"
                      style={{ fontSize: "12px", marginBottom: "18px" }}
                    >
                      <Clock
                        size={13}
                        style={{
                          display: "inline",
                          marginRight: "4px",
                          verticalAlign: "middle",
                        }}
                      />
                      {s.minutes} minutes · {s.category_name ? `${s.category_name} Group Session` : "1-on-1 personal check-in"}
                    </p>

                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      <AnimatedButton
                        className="btn primary wide"
                        style={{ flex: 1 }}
                        onClick={async () => {
                          try {
                            const result = await call(
                              "/live-sessions/" + s.id + "/join",
                            );
                            if (result.external) {
                              window.open(result.url, "_blank", "noopener,noreferrer");
                            } else {
                              setJoinUrl(result.url);
                              open("join", s);
                            }
                          } catch (e) {
                            setError("");
                            setJoinNotice({
                              session: s,
                              message: (e as Error).message,
                            });
                          }
                        }}
                      >
                        <Camera size={16} />
                        Join Live Room
                      </AnimatedButton>

                      <button
                        type="button"
                        className="btn secondary"
                        title="Copy meeting link"
                        onClick={() => {
                          const link =
                            s.meeting_url ||
                            (s.room
                              ? `${window.location.origin}/meet?room=${s.room}`
                              : `${window.location.origin}/sessions?session=${s.id}`);
                          navigator.clipboard.writeText(link);
                          setCopiedId(s.id);
                          setTimeout(() => setCopiedId(""), 2000);
                        }}
                        style={{ padding: "0 14px" }}
                      >
                        {copiedId === s.id ? <Check size={15} /> : <Copy size={15} />}
                      </button>
                    </div>

                    <small
                      style={{ marginTop: "12px", color: "var(--muted-light)" }}
                    >
                      {highlightedId === s.id
                        ? "Ready to join your category live session"
                        : "Room access opens 10 minutes prior to session"}
                    </small>
                  </motion.section>
                </StaggerItem>
              ))}
            </StaggerWrap>

            {!sessions.length && (
              <FadeUp delay={0.2}>
                <div
                  style={{
                    textAlign: "center",
                    padding: "48px 20px",
                    background: "#ffffff",
                    borderRadius: "var(--radius-xl)",
                    border: "1px solid var(--line)",
                  }}
                >
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ repeat: Infinity, duration: 2.5, ease: "easeInOut" }}
                  >
                    <Video
                      size={36}
                      style={{
                        color: "var(--primary)",
                        opacity: 0.6,
                        margin: "0 auto 12px",
                      }}
                    />
                  </motion.div>
                  <h3
                    style={{
                      fontSize: "17px",
                      color: "var(--ink)",
                      marginBottom: "8px",
                    }}
                  >
                    A conversation to look forward to
                  </h3>
                  <p
                    style={{
                      color: "var(--muted)",
                      fontSize: "13px",
                      maxWidth: "380px",
                      margin: "0 auto 20px",
                    }}
                  >
                    Scheduled one-to-one video consultations with your wellness
                    coach will appear right here.
                  </p>
                  <Link href="/appointments" className="btn primary">
                    Book a Check-in with Coach
                  </Link>
                </div>
              </FadeUp>
            )}
          </div>

          <AnimatePresence>
            {joinNotice && (() => {
              const s = joinNotice.session;
              const startsMs = s?.starts_at ? Date.parse(s.starts_at) : 0;
              const opensAtMs = startsMs ? startsMs - 10 * 60000 : 0;
              const remainingMs = opensAtMs ? opensAtMs - nowMs : 0;
              const shareLink =
                s?.meeting_url ||
                (s?.room && typeof window !== "undefined"
                  ? `${window.location.origin}/meet?room=${s.room}`
                  : typeof window !== "undefined" && s?.id
                    ? `${window.location.origin}/sessions?session=${s.id}`
                    : "");

              return (
                <motion.div
                  key="live-join-popup"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setJoinNotice(null)}
                  style={{
                    position: "fixed",
                    inset: 0,
                    zIndex: 1200,
                    background: "rgba(11, 29, 23, 0.58)",
                    backdropFilter: "blur(8px)",
                    display: "grid",
                    placeItems: "center",
                    padding: "16px",
                  }}
                >
                  <motion.div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="session-popup-title"
                    initial={{ opacity: 0, scale: 0.94, y: 14 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 10 }}
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    onClick={(ev) => ev.stopPropagation()}
                    style={{
                      width: "100%",
                      maxWidth: "440px",
                      borderRadius: "24px",
                      background: "#ffffff",
                      border: "1px solid #d5e6dc",
                      boxShadow: "0 28px 60px -12px rgba(6, 46, 34, 0.35)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        background:
                          "linear-gradient(135deg, #0b3b2c 0%, #0d7261 100%)",
                        padding: "18px 20px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "12px",
                        color: "#ffffff",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                        }}
                      >
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "12px",
                            background: "rgba(255,255,255,0.16)",
                            display: "grid",
                            placeItems: "center",
                          }}
                        >
                          <Clock size={18} />
                        </div>
                        <div>
                          <div
                            style={{
                              fontSize: "10px",
                              fontWeight: 800,
                              letterSpacing: "0.09em",
                              textTransform: "uppercase",
                              color: "#a7f3d0",
                            }}
                          >
                            LIVE VIDEO ROOM
                          </div>
                          <h3
                            id="session-popup-title"
                            style={{
                              margin: "2px 0 0",
                              fontSize: "16px",
                              fontWeight: 800,
                              color: "#ffffff",
                            }}
                          >
                            {s?.title || "Live Coaching Call"}
                          </h3>
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-label="Close popup"
                        onClick={() => setJoinNotice(null)}
                        style={{
                          width: "34px",
                          height: "34px",
                          borderRadius: "999px",
                          border: "1px solid rgba(255,255,255,0.28)",
                          background: "rgba(255,255,255,0.12)",
                          color: "#ffffff",
                          display: "grid",
                          placeItems: "center",
                          cursor: "pointer",
                        }}
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <div style={{ padding: "20px 22px 22px" }}>
                      <div
                        style={{
                          background: "#fffbeb",
                          border: "1px solid #fde68a",
                          color: "#92400e",
                          borderRadius: "14px",
                          padding: "12px 14px",
                          fontSize: "13.5px",
                          fontWeight: 700,
                          lineHeight: 1.45,
                          marginBottom: "14px",
                        }}
                      >
                        {joinNotice.message}
                      </div>

                      {s && (
                        <div
                          style={{
                            background: "#f4faf6",
                            border: "1px solid #dcece2",
                            borderRadius: "14px",
                            padding: "12px 14px",
                            display: "grid",
                            gap: "8px",
                            fontSize: "12.5px",
                            color: "#2b4740",
                            marginBottom: "18px",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              gap: "8px",
                            }}
                          >
                            <span style={{ color: "#5c746e", fontWeight: 600 }}>
                              Scheduled Time
                            </span>
                            <strong style={{ color: "#133c2e" }}>
                              {fmt(s.starts_at)}
                            </strong>
                          </div>
                          {opensAtMs > 0 && (
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                gap: "8px",
                              }}
                            >
                              <span style={{ color: "#5c746e", fontWeight: 600 }}>
                                Room Opens At
                              </span>
                              <strong style={{ color: "#0d7261" }}>
                                {fmt(new Date(opensAtMs).toISOString())}
                              </strong>
                            </div>
                          )}
                          {remainingMs > 0 && (
                            <div
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                gap: "8px",
                                paddingTop: "6px",
                                borderTop: "1px dashed #cde3d6",
                              }}
                            >
                              <span style={{ color: "#5c746e", fontWeight: 600 }}>
                                Opens In
                              </span>
                              <span
                                style={{
                                  background: "#d1fae5",
                                  color: "#065f46",
                                  fontWeight: 800,
                                  padding: "2px 10px",
                                  borderRadius: "999px",
                                  fontVariantNumeric: "tabular-nums",
                                }}
                              >
                                {formatCountdown(remainingMs)}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          flexWrap: "wrap",
                        }}
                      >
                        {shareLink && (
                          <button
                            type="button"
                            className="btn secondary"
                            onClick={() => {
                              navigator.clipboard.writeText(shareLink);
                              setCopiedId(s.id);
                              setTimeout(() => setCopiedId(""), 2000);
                            }}
                            style={{ flex: "1 1 130px" }}
                          >
                            {copiedId === s?.id ? <Check size={15} /> : <Copy size={15} />}
                            {copiedId === s?.id ? "Link Copied" : "Copy Link"}
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn primary"
                          onClick={() => setJoinNotice(null)}
                          style={{ flex: "1 1 140px" }}
                        >
                          Close
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              );
            })()}
          </AnimatePresence>
        </PageTransition>
      )}
    </>
  );
}
