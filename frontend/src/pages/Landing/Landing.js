import React, { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/UserContext";
import { useTheme } from "../../context/ThemeContext";
import {
  FiArrowRight,
  FiBarChart2,
  FiCheck,
  FiClock,
  FiEdit3,
  FiMoon,
  FiShield,
  FiSun,
} from "react-icons/fi";
import { motion } from "framer-motion";
import BrandMark from "../../components/BrandMark";

const EASE = [0.22, 1, 0.36, 1];

const previewBars = [
  { label: "0–40", value: 18, active: false },
  { label: "40–60", value: 36, active: false },
  { label: "60–75", value: 62, active: false },
  { label: "75–90", value: 92, active: true },
  { label: "90–100", value: 48, active: false },
];

const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { darkMode, toggleTheme } = useTheme();

  useEffect(() => {
    if (user) navigate("/home");
  }, [user, navigate]);

  if (user) return null;

  return (
    <div className="min-h-screen bg-[color:var(--bg-primary)] text-[color:var(--text-primary)]">
      {/* ── Navigation ── */}
      <header className="sticky top-0 z-50 bg-[color:var(--bg-primary)]/95 border-b border-[color:var(--border)]">
        <div className="max-w-[1200px] mx-auto flex items-center justify-between px-6 h-16">
          <Link to="/" className="no-underline flex items-center">
            <BrandMark />
          </Link>

          <div className="flex items-center gap-3">
            <button
              className="w-9 h-9 bg-transparent border border-[color:var(--border)] rounded-lg cursor-pointer text-[color:var(--text-secondary)] flex items-center justify-center transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]"
              onClick={toggleTheme}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              aria-label="Toggle theme"
            >
              {darkMode ? <FiSun size={16} strokeWidth={1.6} /> : <FiMoon size={16} strokeWidth={1.6} />}
            </button>
            <Link
              to="/login"
              className="hidden sm:inline-flex items-center h-9 px-3 text-sm font-medium text-[color:var(--text-secondary)] no-underline rounded-lg transition-colors duration-150 hover:text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)]"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-sm font-medium no-underline bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] transition-[background-color,transform] duration-150 hover:bg-[color:var(--btn-primary-bg-hover)] active:scale-[0.98]"
            >
              Create account
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* ── Hero ── */}
        <section className="px-6 pt-16 pb-20 md:pt-24 md:pb-28">
          <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-12 lg:gap-16 items-center">
            {/* Left column: Copy + actions */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE }}
              className="max-w-[520px]"
            >
              <h1 className="text-[40px] sm:text-[52px] lg:text-[60px] font-medium leading-[1.06] tracking-[-0.03em] text-[color:var(--text-primary)] mb-5">
                Exams that grade themselves and show what worked
              </h1>

              <p className="text-[17px] leading-[1.6] text-[color:var(--text-secondary)] mb-8 max-w-[460px]">
                Build quizzes with objective and descriptive questions, run proctored single attempts, and inspect per-question difficulty right after submission.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to="/register"
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-lg text-sm font-medium no-underline bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] transition-[background-color,transform] duration-150 hover:bg-[color:var(--btn-primary-bg-hover)] active:scale-[0.98]"
                >
                  Start free as student
                  <FiArrowRight size={15} strokeWidth={1.6} />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center justify-center h-11 px-5 rounded-lg text-sm font-medium no-underline bg-[color:var(--bg-card)] text-[color:var(--text-primary)] border border-[color:var(--border)] transition-colors duration-150 hover:bg-[color:var(--bg-hover)]"
                >
                  Sign in
                </Link>
              </div>
            </motion.div>

            {/* Right column: Coded product preview (the hero moment) */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08, ease: EASE }}
              className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-2xl shadow-float overflow-hidden"
            >
              {/* Top exam bar */}
              <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[color:var(--border)]">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-[color:var(--text-muted)] px-2 py-0.5 rounded-sm bg-[color:var(--bg-hover)] tabular shrink-0">
                    PHY-204
                  </span>
                  <span className="text-sm font-medium text-[color:var(--text-primary)] truncate">
                    Classical Mechanics Midterm
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono text-xs tabular">
                  <span className="inline-flex items-center gap-1.5 text-[color:var(--success)]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[color:var(--success)]" />
                    Proctored
                  </span>
                  <span className="inline-flex items-center gap-1 text-[color:var(--text-primary)]">
                    <FiClock size={12} strokeWidth={1.6} />
                    18:42
                  </span>
                </div>
              </div>

              {/* Active question sheet */}
              <div className="p-5 sm:p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs text-[color:var(--text-muted)] tabular">
                    Question 4 of 12 · 2 marks
                  </span>
                  <span className="font-mono text-xs text-[color:var(--text-secondary)]">
                    MCQ
                  </span>
                </div>

                <p className="text-[15px] font-medium text-[color:var(--text-primary)] leading-snug mb-4">
                  Which quantity remains conserved for a particle moving under a central force?
                </p>

                <div className="flex flex-col gap-2">
                  {[
                    { key: "A", text: "Linear momentum", selected: false },
                    { key: "B", text: "Angular momentum", selected: true },
                    { key: "C", text: "Kinetic energy alone", selected: false },
                    { key: "D", text: "Radial acceleration", selected: false },
                  ].map((opt) => (
                    <div
                      key={opt.key}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-sm ${
                        opt.selected
                          ? "border-[color:var(--accent)] bg-[color:var(--accent-light)] text-[color:var(--text-primary)]"
                          : "border-[color:var(--border)] bg-transparent text-[color:var(--text-secondary)]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-6 h-6 rounded-sm font-mono text-xs flex items-center justify-center shrink-0 ${
                            opt.selected
                              ? "bg-[color:var(--accent)] text-[color:var(--accent-ink)]"
                              : "bg-[color:var(--bg-hover)] text-[color:var(--text-muted)]"
                          }`}
                        >
                          {opt.key}
                        </span>
                        <span className={opt.selected ? "font-medium" : ""}>{opt.text}</span>
                      </div>
                      {opt.selected && (
                        <FiCheck size={15} strokeWidth={2} className="text-[color:var(--accent)] shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Quiet analytics footer strip */}
              <div className="px-5 sm:px-6 py-4 bg-[color:var(--bg-secondary)]/60 border-t border-[color:var(--border)] grid grid-cols-[1fr_auto] gap-6 items-end">
                <div>
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="text-[color:var(--text-secondary)]">Score distribution</span>
                    <span className="font-mono text-[color:var(--text-muted)] tabular">48 attempts</span>
                  </div>
                  <div className="flex items-end gap-2 h-12">
                    {previewBars.map((bar) => (
                      <div key={bar.label} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                        <div
                          className={`w-full rounded-sm ${
                            bar.active ? "bg-[color:var(--accent)]" : "bg-[color:var(--text-muted)]/25"
                          }`}
                          style={{ height: `${bar.value}%` }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-[24px] font-medium text-[color:var(--text-primary)] leading-none tabular">
                    78%
                  </div>
                  <div className="text-xs text-[color:var(--text-muted)] mt-1">Median score</div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── Capabilities ledger ── */}
        <section className="border-t border-[color:var(--border)]">
          <div className="max-w-[1200px] mx-auto px-6 py-16 md:py-20">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <h2 className="text-[28px] md:text-[32px] font-medium tracking-[-0.02em] text-[color:var(--text-primary)]">
                Built for the full exam cycle
              </h2>
              <p className="text-sm text-[color:var(--text-secondary)] max-w-[380px]">
                Every step from drafting questions to reviewing student attempts lives in one place.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border-t border-[color:var(--border)]">
              {[
                {
                  num: "01",
                  icon: FiEdit3,
                  title: "Create & publish",
                  desc: "Combine MCQ, multi-select, true/false, and descriptive questions with time limits, difficulty tags, and share codes.",
                },
                {
                  num: "02",
                  icon: FiShield,
                  title: "Proctor single attempts",
                  desc: "Full-screen enforcement, tab-switch tracking, and webcam checks stop an attempt automatically once the warning limit is hit.",
                },
                {
                  num: "03",
                  icon: FiBarChart2,
                  title: "Grade & analyze",
                  desc: "Objective items score immediately while descriptive answers wait for teacher review. Spot hard questions with difficulty and discrimination stats.",
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.num}
                    className={`py-8 md:py-10 ${
                      idx > 0 ? "border-t md:border-t-0 md:border-l border-[color:var(--border)] md:pl-8" : ""
                    } ${idx < 2 ? "md:pr-8" : ""}`}
                  >
                    <div className="flex items-center justify-between mb-6 text-[color:var(--text-muted)]">
                      <span className="font-mono text-xs tabular">{item.num}</span>
                      <Icon size={16} strokeWidth={1.6} />
                    </div>
                    <h3 className="text-[17px] font-medium text-[color:var(--text-primary)] mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-[color:var(--text-secondary)]">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Question formats strip ── */}
        <section className="border-t border-[color:var(--border)] bg-[color:var(--bg-card)]">
          <div className="max-w-[1200px] mx-auto px-6 py-14 md:py-16 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-8 items-start">
            <div>
              <h2 className="text-lg font-medium text-[color:var(--text-primary)] mb-1">
                Four question formats
              </h2>
              <p className="text-sm text-[color:var(--text-secondary)]">
                Mix auto-graded and manual items in the same quiz.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              {[
                { code: "MCQ", name: "Single choice", mode: "Auto-graded" },
                { code: "MSQ", name: "Multi-select", mode: "Auto-graded" },
                { code: "T / F", name: "True or false", mode: "Auto-graded" },
                { code: "DESC", name: "Descriptive", mode: "Teacher review" },
              ].map((q) => (
                <div key={q.code} className="border-l border-[color:var(--border)] pl-4">
                  <div className="font-mono text-xs text-[color:var(--accent)] mb-2">{q.code}</div>
                  <div className="text-sm font-medium text-[color:var(--text-primary)]">{q.name}</div>
                  <div className="text-xs text-[color:var(--text-muted)] mt-0.5">{q.mode}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-[color:var(--border)] bg-[color:var(--bg-primary)]">
        <div className="max-w-[1200px] mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BrandMark size="sm" />
            <p className="text-[13px] text-[color:var(--text-muted)] mt-2">
              Quiz authoring, proctoring, and analytics for classrooms.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-[13px] text-[color:var(--text-secondary)]">
            <Link to="/register" className="text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)]">
              Create account
            </Link>
            <Link to="/login" className="text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)]">
              Sign in
            </Link>
            <span className="text-[color:var(--text-muted)]">
              Built by Tukaram Chate
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
