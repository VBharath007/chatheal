"use client";

import { GraduationCap, Heart, Leaf, Award, CheckCircle, Shield, Droplet, Activity, Sun, Moon, ArrowRight } from "lucide-react";
import { SectionHeading, FeatureCard, Action, Reveal, IconTile } from "@/components/design/GlassUI";
import SujithaHero from "@/components/store/SujithaHero";
import Link from "next/link";

export default function Team() {
  return (
    <main className="gl-page">
      {/* EXECUTIVE HERO BANNER */}
      <SujithaHero />

      {/* SUJITHA'S STORY & PROFILE SECTION */}
      <section className="gl-container gl-section gl-section-compact">
        <div className="gl-team-grid">
          <Reveal className="gl-glass gl-coach-profile">
            <div className="gl-profile-art">
              <div className="gl-profile-circle" style={{ overflow: "hidden", border: "2px solid #5ADE96" }}>
                <img
                  src="/images/sujitha_executive_portrait.jpeg"
                  alt="Sujitha - Founder of Chat Heal"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              </div>
              <Leaf className="gl-profile-leaf" size={120} strokeWidth={0.8} />
              <span className="gl-profile-label">FOUNDER & NUTRITIONIST</span>
            </div>

            <div className="gl-profile-body">
              <span className="gl-kicker" style={{ color: "#0d7261", fontWeight: 700 }}>
                FOUNDER · CHAT HEAL
              </span>
              <h2>Sujitha</h2>
              <p>Nutrition & Dietetics Practitioner</p>

              {/* EXACT QUALIFICATIONS FROM PPT */}
              <div className="gl-credentials" style={{ display: "flex", flexWrap: "wrap", gap: "8px", margin: "16px 0" }}>
                <span className="gl-pill" style={{ background: "#e2f2e7", color: "#1d684f", fontWeight: 700 }}>
                  <GraduationCap size={15} style={{ display: "inline", marginRight: "4px" }} /> PGND
                </span>
                <span className="gl-pill" style={{ background: "#f2f8f3", color: "#244c34", fontWeight: 600 }}>MPhil</span>
                <span className="gl-pill" style={{ background: "#f2f8f3", color: "#244c34", fontWeight: 600 }}>MBA</span>
                <span className="gl-pill" style={{ background: "#f2f8f3", color: "#244c34", fontWeight: 600 }}>MCA</span>
              </div>

              <p style={{ fontSize: "12px", color: "#647d76", lineHeight: "1.6", margin: "12px 0 20px" }}>
                *Credentials verified from official Chat Heal presentation: PGND (Nutrition & Dietetics), MPhil, MBA, MCA.
              </p>

              <Action href="/contact">Book a Consultation</Action>
            </div>
          </Reveal>

          <Reveal className="gl-coach-story">
            <span className="gl-kicker">OUR APPROACH TO FOOD</span>
            <h2>
              &ldquo;One Body.<br />
              <span>One Unique Health Plan.&rdquo;</span>
            </h2>
            <p className="gl-copy">
              Sujitha started Chat Heal with one clear belief: no two people need the exact same diet. Instead of treating people like numbers, she learns about your daily life, home food habits, stress levels, and health history first.
            </p>
            <p className="gl-copy">
              With her training in Nutrition &amp; Dietetics (PGND) and strong analytical background (MCA, MBA, MPhil), Sujitha looks at the whole picture — digestion, water intake, natural detox drinks, sleep, and gentle movement.
            </p>

            <div className="gl-glass gl-coach-note" style={{ margin: "24px 0", padding: "20px", borderRadius: "16px" }}>
              <IconTile icon={Heart} tone="rose" />
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: 700, margin: "0 0 6px" }}>Our Promise</h3>
                <p style={{ fontSize: "14px", margin: 0, color: "var(--gl-muted)" }}>
                  &ldquo;We do not give everyone the same diet chart. We listen first, understand your body, and build a natural plan you can comfortably follow.&rdquo;
                </p>
              </div>
            </div>

            <p className="gl-copy">
              Through caring 1-on-1 support, Sujitha helps clients let go of unhealthy habits, manage sugar, thyroid, or weight issues, and feel energetic with real home food.
            </p>
          </Reveal>
        </div>
      </section>

      {/* AREAS OF FOCUS & WELLNESS GUIDANCE */}
      <section className="gl-soft-band">
        <div className="gl-container gl-section">
          <SectionHeading
            eyebrow="HEALTH &amp; DIET SUPPORT"
            title={<>Health Areas We Focus On<br /><span>Guided Personally by Sujitha.</span></>}
            text="Practical, easy-to-follow food and lifestyle support tailored for every stage of life."
            centered
          />
          <div className="gl-guidance-grid">
            <Reveal className="gl-guidance-card">
              <div className="gl-guidance-img-wrap">
                <img
                  src="/images/biochemical_nutrition.jpg"
                  alt="Metabolic Health & Diabetes Nutrition"
                />
                <span className="gl-guidance-badge">Blood Sugar & Energy</span>
                <div style={{ position: "absolute", top: "12px", right: "12px", zIndex: 2 }}>
                  <IconTile icon={Activity} tone="green" small />
                </div>
              </div>
              <div className="gl-guidance-body">
                <div>
                  <div className="gl-guidance-chips">
                    <span className="gl-guidance-chip">✨ Normal Home Food</span>
                    <span className="gl-guidance-chip">🩺 Steady Glucose</span>
                    <span className="gl-guidance-chip">⚡ No Energy Crash</span>
                  </div>
                  <h3>Blood Sugar &amp; Diabetes Care</h3>
                  <p>
                    Avoid sudden sugar spikes and afternoon tiredness. Enjoy balanced home meals with plenty of fiber and smart meal timings without starving.
                  </p>
                </div>
                <Link href="/assessment" className="gl-guidance-link">
                  Start Your Guidance <ArrowRight size={15} />
                </Link>
              </div>
            </Reveal>

            <Reveal className="gl-guidance-card">
              <div className="gl-guidance-img-wrap">
                <img
                  src="/images/pillar2_hydration_detox.jpg"
                  alt="Natural Detox & Clean Hydration"
                />
                <span className="gl-guidance-badge">Organ Cleanse</span>
                <div style={{ position: "absolute", top: "12px", right: "12px", zIndex: 2 }}>
                  <IconTile icon={Droplet} tone="blue" small />
                </div>
              </div>
              <div className="gl-guidance-body">
                <div>
                  <div className="gl-guidance-chips">
                    <span className="gl-guidance-chip">🌿 Natural Flush</span>
                    <span className="gl-guidance-chip">💧 Anti-Bloating</span>
                    <span className="gl-guidance-chip">🍋 Kitchen Elixirs</span>
                  </div>
                  <h3>Natural Body Cleanse</h3>
                  <p>
                    No harsh juice fasts or powders. We use simple kitchen ingredients like ginger, mint, lemon, and turmeric to help your body feel light and refreshed.
                  </p>
                </div>
                <Link href="/assessment" className="gl-guidance-link">
                  Start Your Guidance <ArrowRight size={15} />
                </Link>
              </div>
            </Reveal>

            <Reveal className="gl-guidance-card">
              <div className="gl-guidance-img-wrap">
                <img
                  src="/images/natural_wholefoods.jpg"
                  alt="Heart Health & Cholesterol Care"
                />
                <span className="gl-guidance-badge">Heart & Lipids</span>
                <div style={{ position: "absolute", top: "12px", right: "12px", zIndex: 2 }}>
                  <IconTile icon={Heart} tone="rose" small />
                </div>
              </div>
              <div className="gl-guidance-body">
                <div>
                  <div className="gl-guidance-chips">
                    <span className="gl-guidance-chip">❤️ Lower Bad LDL</span>
                    <span className="gl-guidance-chip">🫀 Clean Arteries</span>
                    <span className="gl-guidance-chip">🥑 Omega-3 Rich</span>
                  </div>
                  <h3>Heart &amp; Cholesterol Care</h3>
                  <p>
                    Care for your heart naturally with healthy home foods, garlic, seeds, and fiber that help keep cholesterol and triglycerides in a healthy range.
                  </p>
                </div>
                <Link href="/assessment" className="gl-guidance-link">
                  Start Your Guidance <ArrowRight size={15} />
                </Link>
              </div>
            </Reveal>

            <Reveal className="gl-guidance-card">
              <div className="gl-guidance-img-wrap">
                <img
                  src="/images/steaming-bowl-bg.jpg"
                  alt="Thyroid & Hormonal Support"
                />
                <span className="gl-guidance-badge">Hormones & Thyroid</span>
                <div style={{ position: "absolute", top: "12px", right: "12px", zIndex: 2 }}>
                  <IconTile icon={Shield} tone="violet" small />
                </div>
              </div>
              <div className="gl-guidance-body">
                <div>
                  <div className="gl-guidance-chips">
                    <span className="gl-guidance-chip">⚖️ Hormone Reset</span>
                    <span className="gl-guidance-chip">🦋 Thyroid Boost</span>
                    <span className="gl-guidance-chip">💆‍♀️ Hair & Skin Vitality</span>
                  </div>
                  <h3>Thyroid, PCOD &amp; Hormones</h3>
                  <p>
                    Say goodbye to slow energy, sudden weight gain, and tiredness. Eating the right mineral-rich home foods helps bring back natural hormone balance.
                  </p>
                </div>
                <Link href="/assessment" className="gl-guidance-link">
                  Start Your Guidance <ArrowRight size={15} />
                </Link>
              </div>
            </Reveal>

            <Reveal className="gl-guidance-card">
              <div className="gl-guidance-img-wrap">
                <img
                  src="/images/fresh_harvest_board.jpg"
                  alt="Sustainable Weight Management"
                />
                <span className="gl-guidance-badge">Fat Loss & Fitness</span>
                <div style={{ position: "absolute", top: "12px", right: "12px", zIndex: 2 }}>
                  <IconTile icon={Sun} tone="amber" small />
                </div>
              </div>
              <div className="gl-guidance-body">
                <div>
                  <div className="gl-guidance-chips">
                    <span className="gl-guidance-chip">🔥 Burn Belly Fat</span>
                    <span className="gl-guidance-chip">🥗 Never Starve</span>
                    <span className="gl-guidance-chip">🎯 Lifelong Results</span>
                  </div>
                  <h3>Healthy Weight Loss</h3>
                  <p>
                    Lose belly fat with tasty, filling meals cooked in your own kitchen. Keep the weight off long term without crash dieting.
                  </p>
                </div>
                <Link href="/assessment" className="gl-guidance-link">
                  Start Your Guidance <ArrowRight size={15} />
                </Link>
              </div>
            </Reveal>

            <Reveal className="gl-guidance-card">
              <div className="gl-guidance-img-wrap">
                <img
                  src="/images/pillar4_restorative_sleep.jpg"
                  alt="Restorative Sleep & Yoga Stamina"
                />
                <span className="gl-guidance-badge">Sleep & Stamina</span>
                <div style={{ position: "absolute", top: "12px", right: "12px", zIndex: 2 }}>
                  <IconTile icon={Moon} tone="orange" small />
                </div>
              </div>
              <div className="gl-guidance-body">
                <div>
                  <div className="gl-guidance-chips">
                    <span className="gl-guidance-chip">😴 8-Hour Deep Sleep</span>
                    <span className="gl-guidance-chip">🧘‍♀️ Stress Release</span>
                    <span className="gl-guidance-chip">🌅 Wake Up Energized</span>
                  </div>
                  <h3>Sleep, Yoga &amp; Daily Stamina</h3>
                  <p>
                    Better bedtime habits, evening relaxation, and gentle yoga stretches so you sleep deeply and wake up fresh every morning.
                  </p>
                </div>
                <Link href="/assessment" className="gl-guidance-link">
                  Start Your Guidance <ArrowRight size={15} />
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="gl-container gl-section">
        <Reveal className="gl-cta">
          <div>
            <span className="gl-kicker">WORK DIRECTLY WITH SUJITHA</span>
            <h2>Take the First Step Toward<br /><span>A Healthier You.</span></h2>
            <p>Schedule your 1-on-1 intake assessment with Sujitha and receive a nutrition plan tailored to your body.</p>
          </div>
          <div className="gl-cta-actions">
            <Action href="/assessment">BOOK NOW</Action>
            <Link href="/contact" style={{ color: "#365c3e", fontWeight: 650 }}>Ask a question</Link>
          </div>
          <Leaf className="gl-cta-decoration" size={190} strokeWidth={0.7} aria-hidden="true" />
        </Reveal>
      </section>
    </main>
  );
}
