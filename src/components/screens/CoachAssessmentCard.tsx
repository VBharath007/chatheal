"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CreditCard, MessageSquareText, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { usePortal } from "../portal-context";

type AssessmentStatus = {
  id: string;
  name: string;
  email: string;
  status: "submitted" | "reviewed" | "paid";
  owner_message: string;
  recommended_package: string;
  selected_package: string;
  amount: number;
  payment_ref: string;
  paid_at: string;
};

const PACKAGE_OPTIONS = [
  { name: "1-Month Kickstart", amount: 2999, desc: "Personalized meal plan & weekly check-in" },
  { name: "3-Month Metabolic Reset", amount: 7999, desc: "Full 12-week coaching, daily tracking & calls" },
  { name: "6-Month Transformation", amount: 14999, desc: "Complete clinical reversal & priority support" },
];

export default function CoachAssessmentCard() {
  const { admin, demo, user } = usePortal();
  const [record, setRecord] = useState<AssessmentStatus | null>(null);
  const [selectedPkg, setSelectedPkg] = useState(PACKAGE_OPTIONS[1].name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function loadStatus() {
    if (admin || demo || !user?.email) return;
    try {
      const res = await api("/my-assessment-status");
      if (res && typeof res === "object") {
        setRecord(res);
        if (res.recommended_package) setSelectedPkg(res.recommended_package);
      } else {
        setRecord(null);
      }
    } catch {
      // ignore quietly if unavailable
    }
  }

  useEffect(() => {
    void loadStatus();
    const onLinked = () => void loadStatus();
    window.addEventListener("chatheal-assessment-linked", onLinked);
    return () => {
      window.removeEventListener("chatheal-assessment-linked", onLinked);
    };
  }, [admin, demo, user?.email]);

  async function payNow() {
    if (!record?.id) return;
    const pkg = PACKAGE_OPTIONS.find((p) => p.name === selectedPkg) || PACKAGE_OPTIONS[1];
    setBusy(true);
    setError("");
    try {
      const updated = await api(`/public/assessments/${record.id}/pay`, "POST", {
        selected_package: pkg.name,
        amount: pkg.amount,
      });
      setRecord(updated);
    } catch (e) {
      setError((e as Error)?.message || "Payment failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (admin || demo || !record) return null;

  return (
    <section
      style={{
        borderRadius: "18px",
        padding: "20px 24px",
        background: "linear-gradient(135deg, #f0fdf4 0%, #ffffff 100%)",
        border: "1px solid #bbf7d0",
        marginBottom: "20px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "10px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <MessageSquareText size={20} style={{ color: "#0d7261" }} />
          <strong style={{ fontSize: "16px", color: "#0f172a" }}>
            {record.status === "paid"
              ? "Active Membership & Coach Plan"
              : record.status === "reviewed"
                ? "Message from Coach Sujitha — Ready for Payment"
                : "Your Assessment is Under Coach Review"}
          </strong>
        </div>
        <button
          type="button"
          className="btn secondary"
          onClick={() => void loadStatus()}
          style={{ padding: "6px 12px", fontSize: "12px" }}
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {record.owner_message && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "12px",
            background: "#ecfdf5",
            border: "1px solid #a7f3d0",
            color: "#065f46",
            marginBottom: "14px",
            whiteSpace: "pre-wrap",
          }}
        >
          <strong>Coach Sujitha:</strong> {record.owner_message}
        </div>
      )}

      {record.status === "submitted" && !record.owner_message && (
        <p style={{ margin: 0, color: "#475569", fontSize: "14px" }}>
          We received your Personalized Nutrition &amp; Wellness Assessment for{" "}
          <strong>{record.email}</strong>. Once Coach Sujitha sends her message, your package payment options will unlock right here.
        </p>
      )}

      {record.status === "reviewed" && (
        <div>
          <div style={{ display: "grid", gap: "10px", marginBottom: "14px" }}>
            {PACKAGE_OPTIONS.map((pkg) => {
              const active = selectedPkg === pkg.name;
              const rec = record.recommended_package === pkg.name;
              return (
                <label
                  key={pkg.name}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    padding: "12px 14px",
                    borderRadius: "12px",
                    cursor: "pointer",
                    border: active ? "2px solid #0d7261" : "1px solid #cbd5e1",
                    background: active ? "#f0fdf4" : "#ffffff",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <input
                      type="radio"
                      name="portalPayPkg"
                      checked={active}
                      onChange={() => setSelectedPkg(pkg.name)}
                    />
                    <div>
                      <strong>{pkg.name}</strong>
                      {rec && (
                        <span
                          style={{
                            marginLeft: "8px",
                            fontSize: "11px",
                            background: "#dcfce7",
                            color: "#166534",
                            padding: "2px 8px",
                            borderRadius: "999px",
                          }}
                        >
                          Recommended
                        </span>
                      )}
                      <div style={{ fontSize: "12px", color: "#475569" }}>{pkg.desc}</div>
                    </div>
                  </div>
                  <strong style={{ color: "#0d7261" }}>
                    ₹{pkg.amount.toLocaleString("en-IN")}
                  </strong>
                </label>
              );
            })}
          </div>
          {error && (
            <p style={{ color: "#b91c1c", fontSize: "13px", marginBottom: "10px" }}>{error}</p>
          )}
          <button
            type="button"
            className="btn primary"
            disabled={busy}
            onClick={() => void payNow()}
          >
            <CreditCard size={16} />{" "}
            {busy
              ? "Processing Payment..."
              : `Pay ₹${(PACKAGE_OPTIONS.find((p) => p.name === selectedPkg)?.amount || 7999).toLocaleString("en-IN")} Now`}
          </button>
        </div>
      )}

      {record.status === "paid" && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flexWrap: "wrap",
            padding: "10px 14px",
            borderRadius: "12px",
            background: "#dcfce7",
            color: "#14532d",
            fontSize: "14px",
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} />
          <span>
            PAID · {record.selected_package} (₹{Number(record.amount || 0).toLocaleString("en-IN")})
          </span>
          <span style={{ fontWeight: 400, fontSize: "12px" }}>
            Ref: {record.payment_ref}
          </span>
        </div>
      )}
    </section>
  );
}
