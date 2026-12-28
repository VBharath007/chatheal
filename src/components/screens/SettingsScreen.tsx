"use client";

import {
  useState } from "react";
import {
  BadgeCheck,
  Check,
  Copy,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  ShieldCheck,
  User,
  RefreshCw,
  Upload,
} from "lucide-react";
import { resolveMediaUrl } from "@/lib/api";
import { processLocalImageUpload } from "@/lib/imageUpload";
import {
  evaluatePasswordStrength,
  generateStrongPassword,
} from "@/lib/passwordStrength";
import {
  PageTransition,
  FadeUp,
  StaggerWrap,
  StaggerItem,
  AnimatedButton,
  motion,
} from "../motion";

import { usePortal } from "../portal-context";
import { Field } from "../ui";

export default function SettingsScreen() {
  const {
    admin,
    section,
    user,
    setUser,
    busy,
    setBusy,
    setError,
    setNotice,
    form,
    call,
    update,
  } = usePortal();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwStatus, setPwStatus] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [copiedPw, setCopiedPw] = useState(false);
  const [avatarDraft, setAvatarDraft] = useState<string | undefined>(undefined);
  const [genderDraft, setGenderDraft] = useState<string | undefined>(undefined);
  const displayedAvatar = avatarDraft !== undefined ? avatarDraft : String(user?.avatar || "");
  const displayedGender = genderDraft !== undefined ? genderDraft : String(user?.gender || "");
  const strength = evaluatePasswordStrength(newPassword);

  const handleGenerateStrong = () => {
    const generated = generateStrongPassword(16);
    setNewPassword(generated);
    setConfirmPassword(generated);
    setShowPasswords(true);
    setPwStatus(null);
  };

  const handleCopyStrong = async () => {
    if (!newPassword) return;
    try {
      await navigator.clipboard.writeText(newPassword);
      setCopiedPw(true);
      setTimeout(() => setCopiedPw(false), 2000);
    } catch {}
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwStatus(null);
    if (!strength.isStrong) {
      setPwStatus({
        type: "err",
        text: "Please use a strong password (10+ characters with uppercase, lowercase, number, and symbol).",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwStatus({ type: "err", text: "New password and confirmation do not match." });
      return;
    }
    setPwBusy(true);
    try {
      await call("/auth/change-password", "POST", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwStatus({
        type: "ok",
        text: "Password updated to a strong breach-safe password! Allow Chrome to update your saved password.",
      });
    } catch (err) {
      setPwStatus({ type: "err", text: (err as Error)?.message || "Could not update password." });
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <>
      {section === "settings" && (
        <PageTransition>
          <StaggerWrap className="settings-grid">
            {/* Member Profile Settings */}
            <StaggerItem>
              <section className="panel">
                <div className="section-heading" style={{ marginBottom: "20px" }}>
                  <div>
                    <span className="eyebrow">PERSONAL PROFILE</span>
                    <h2>Your Account & Preferences</h2>
                  </div>
                </div>

                {/* Avatar Preview */}
                <motion.div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "16px",
                    padding: "16px 20px",
                    background: "linear-gradient(135deg, #f0f8f4 0%, #e6f5ec 100%)",
                    border: "1px solid rgba(13, 114, 97, 0.15)",
                    borderRadius: "var(--radius-md)",
                    marginBottom: "24px",
                  }}
                  whileHover={{ scale: 1.01 }}
                >
                  <motion.span
                    className="avatar large"
                    style={{ width: "52px", height: "52px", fontSize: "20px", overflow: "hidden" }}
                    whileHover={{ scale: 1.08, rotate: 4 }}
                  >
                    {displayedAvatar ? (
                      <img
                        src={resolveMediaUrl(displayedAvatar)}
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
                  </motion.span>
                  <div style={{ flex: 1 }}>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: "6px" }}
                    >
                      <b style={{ fontSize: "16px", color: "var(--ink)" }}>
                        {user.name}
                      </b>
                      <BadgeCheck size={18} style={{ color: "var(--primary)" }} />
                    </div>
                    <small style={{ color: "var(--primary)", fontWeight: 600 }}>
                      Active Wellness Member
                    </small>
                    <div
                      style={{
                        fontSize: "11px",
                        color: "var(--muted)",
                        marginTop: "2px",
                      }}
                    >
                      Guided by: ChatHeal Certified Health Coaches
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <label
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "7px 12px",
                        borderRadius: "10px",
                        background: "var(--primary)",
                        color: "#ffffff",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      <Upload size={13} />
                      <span>{displayedAvatar ? "Change Photo" : "Upload Photo"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        style={{ display: "none" }}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          try {
                            const processed = await processLocalImageUpload(
                              file,
                              320,
                              320,
                              0.8,
                            );
                            setAvatarDraft(processed.dataUrl);
                          } catch (err) {
                            setError((err as Error).message);
                          }
                        }}
                      />
                    </label>
                    {displayedAvatar && (
                      <button
                        type="button"
                        onClick={() => setAvatarDraft("")}
                        style={{
                          padding: "7px 10px",
                          borderRadius: "10px",
                          border: "1px solid rgba(13, 114, 97, 0.2)",
                          background: "#ffffff",
                          color: "var(--muted)",
                          fontSize: "12px",
                          cursor: "pointer",
                        }}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </motion.div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setBusy(true);
                    try {
                      const u = await call("/profile", "PATCH", {
                        name: form.name || user.name,
                        avatar: displayedAvatar,
                        gender: displayedGender,
                      });
                      setUser(u);
                      setAvatarDraft(undefined);
                      setGenderDraft(undefined);
                      setNotice("Your profile details have been saved");
                    } catch (e) {
                      setError((e as Error).message);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <Field label="Full Name" hint="How your coach addresses you">
                    <input
                      defaultValue={user.name}
                      required
                      minLength={2}
                      placeholder="Your full name"
                      onChange={(e) => update("name", e.target.value)}
                    />
                  </Field>

                  <Field
                    label="Registered Email"
                    hint="Used for sign in and session reminders"
                  >
                    <input
                      value={user.email}
                      disabled
                      style={{ background: "#f8faf9", color: "var(--muted)" }}
                    />
                  </Field>

                  <Field label="Gender">
                    <select
                      value={displayedGender}
                      onChange={(e) => setGenderDraft(e.target.value)}
                    >
                      <option value="">Prefer not to say / Auto</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </Field>

                  <Field label="Account Type">
                    <input
                      value="Personal Wellness Portal (Member Access)"
                      disabled
                      style={{ background: "#f8faf9", color: "var(--muted)" }}
                    />
                  </Field>

                  <AnimatedButton
                    className="btn primary"
                    disabled={busy}
                    style={{ marginTop: "12px" }}
                    type="submit"
                  >
                    {busy ? "Saving…" : "Save Profile Details"}
                    <Check size={16} />
                  </AnimatedButton>
                </form>

                {/* Change Password & Breach Protection Section */}
                <div
                  style={{
                    marginTop: "28px",
                    paddingTop: "22px",
                    borderTop: "1px solid rgba(13, 114, 97, 0.16)",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
                    <div>
                      <span className="eyebrow">ACCOUNT SECURITY</span>
                      <h3 style={{ margin: "4px 0 0", fontSize: 17 }}>Change to a Strong Password</h3>
                    </div>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button
                        type="button"
                        className="btn secondary"
                        onClick={handleGenerateStrong}
                        style={{ padding: "7px 12px", fontSize: 12 }}
                      >
                        <RefreshCw size={13} /> Generate Strong
                      </button>
                      {newPassword && (
                        <button
                          type="button"
                          className="btn secondary"
                          onClick={() => void handleCopyStrong()}
                          style={{ padding: "7px 12px", fontSize: 12 }}
                        >
                          {copiedPw ? <Check size={13} /> : <Copy size={13} />} {copiedPw ? "Copied" : "Copy"}
                        </button>
                      )}
                    </div>
                  </div>

                  <form onSubmit={handlePasswordSubmit}>
                    <Field label="Current Password">
                      <input
                        type={showPasswords ? "text" : "password"}
                        autoComplete="current-password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="Enter current password"
                      />
                    </Field>

                    <Field label="New Strong Password" hint="10+ characters with uppercase, lowercase, number, and symbol">
                      <div style={{ position: "relative" }}>
                        <input
                          type={showPasswords ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Create or generate a strong password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPasswords(!showPasswords)}
                          aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                          style={{
                            position: "absolute",
                            right: 10,
                            top: "50%",
                            transform: "translateY(-50%)",
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            color: "var(--muted)",
                          }}
                        >
                          {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </Field>

                    {newPassword && (
                      <div style={{ margin: "-4px 0 12px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, marginBottom: 4 }}>
                          <span>Password Strength</span>
                          <span style={{ color: strength.color }}>
                            {strength.isBlockedWeak ? "Breached / Too Common" : strength.label}
                          </span>
                        </div>
                        <div style={{ height: 6, borderRadius: 999, background: "#e2e8f0", overflow: "hidden" }}>
                          <div
                            style={{
                              width: `${(strength.score / 5) * 100}%`,
                              height: "100%",
                              background: strength.color,
                              transition: "width 0.2s ease",
                            }}
                          />
                        </div>
                      </div>
                    )}

                    <Field label="Confirm New Password">
                      <input
                        type={showPasswords ? "text" : "password"}
                        autoComplete="new-password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new strong password"
                      />
                    </Field>

                    {pwStatus && (
                      <p
                        role="status"
                        style={{
                          padding: "10px 12px",
                          borderRadius: 10,
                          fontSize: 12.5,
                          fontWeight: 600,
                          marginBottom: 12,
                          background: pwStatus.type === "ok" ? "#ecfdf5" : "#fef2f2",
                          border: `1px solid ${pwStatus.type === "ok" ? "#a7f3d0" : "#fecaca"}`,
                          color: pwStatus.type === "ok" ? "#065f46" : "#991b1b",
                        }}
                      >
                        {pwStatus.text}
                      </p>
                    )}

                    <AnimatedButton
                      type="submit"
                      className="btn primary"
                      disabled={pwBusy}
                    >
                      <KeyRound size={15} />
                      {pwBusy ? "Updating Password…" : "Update to Strong Password"}
                    </AnimatedButton>
                  </form>
                </div>
              </section>
            </StaggerItem>

            {/* Privacy & Trust Card */}
            <StaggerItem>
              <section className="panel settings-note">
                <motion.div
                  style={{
                    width: "48px",
                    height: "48px",
                    borderRadius: "12px",
                    background: "rgba(13, 114, 97, 0.12)",
                    color: "var(--primary)",
                    display: "grid",
                    placeItems: "center",
                    marginBottom: "16px",
                  }}
                  animate={{ y: [0, -3, 0] }}
                  transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                >
                  <ShieldCheck size={28} />
                </motion.div>

                <span className="eyebrow">YOUR PEACE OF MIND</span>
                <h2>Your Wellness, Thoughtfully Handled</h2>

                <p>
                  <strong>Private & Confidential:</strong> Your food diary entries,
                  caloric goals, and consultation notes are strictly visible only to
                  you and your assigned wellness coach. Other members cannot view
                  your activity.
                </p>

                <p>
                  <strong>Personalized Portioning:</strong> Calorie estimates are
                  tailored to standard nutritional databases. Your coach will
                  periodically review your portions and goals to keep you feeling
                  energized.
                </p>

                <div
                  style={{
                    marginTop: "24px",
                    paddingTop: "18px",
                    borderTop: "1px solid rgba(13, 114, 97, 0.15)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    fontSize: "12px",
                    color: "var(--muted)",
                  }}
                >
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "8px" }}
                  >
                    <Lock size={14} style={{ color: "var(--primary)" }} />
                    <span>Encrypted Health Records</span>
                  </div>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "8px" }}
                  >
                    <Globe size={14} style={{ color: "var(--primary)" }} />
                    <span>Automatic Local Timezone Adjustments</span>
                  </div>
                </div>

                <p className="fine-print">
                  Need to change your email or update your health plan? Message your
                  coach directly in your next session.
                </p>
              </section>
            </StaggerItem>
          </StaggerWrap>
        </PageTransition>
      )}
    </>
  );
}
