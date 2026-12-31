import React, { useState, useEffect, useCallback } from "react";
import { dashboardAPI } from "../../api";
import { useParams, useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FiArrowLeft, FiBarChart2, FiX } from "react-icons/fi";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import StatsCard from "../../components/StatsCard";

const DiffBadge = ({ value }) => {
  const pct = Math.round((value ?? 0) * 100);
  const color =
    pct >= 70
      ? "text-[color:var(--success)]"
      : pct >= 40
      ? "text-[color:var(--warning)]"
      : "text-[color:var(--danger)]";
  const label = pct >= 70 ? "Easy" : pct >= 40 ? "Medium" : "Hard";
  return (
    <span className={`text-xs font-mono tabular font-medium ${color}`}>
      {pct}% · {label}
    </span>
  );
};

export default function Analytics() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedQuestion, setSelectedQuestion] = useState(null);

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await dashboardAPI.getQuizAnalytics(id);
      setData(res.data);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to load analytics");
      navigate("/dashboard");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[color:var(--bg-primary)] flex items-center justify-center">
        <div className="spinner w-8 h-8" />
      </div>
    );
  }

  if (!data) return null;

  const {
    quizTitle,
    totalAttempts,
    averageScore,
    medianScore,
    standardDeviation,
    scoreDistribution,
    questionAnalytics,
    hardestQuestions,
    easiestQuestions,
    poorDiscriminators,
  } = data;

  const histogramData = scoreDistribution
    ? Object.entries(scoreDistribution).map(([range, count]) => ({ range, count }))
    : [];
  const maxHistCount = histogramData.reduce((m, d) => Math.max(m, d.count), 0);
  const qRows = questionAnalytics || [];

  return (
    <div className="min-h-screen bg-[color:var(--bg-primary)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <Link
            to="/dashboard"
            className="w-9 h-9 rounded-lg bg-[color:var(--bg-card)] border border-[color:var(--border)] text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)] transition-colors duration-150 flex items-center justify-center no-underline"
            aria-label="Back to dashboard"
          >
            <FiArrowLeft size={16} strokeWidth={1.6} />
          </Link>
          <div>
            <h1 className="text-[24px] font-medium tracking-[-0.02em] text-[color:var(--text-primary)] leading-tight">
              Quiz analytics
            </h1>
            <p className="text-sm text-[color:var(--text-secondary)]">{quizTitle}</p>
          </div>
        </div>

        {totalAttempts === 0 ? (
          <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-14 text-center">
            <FiBarChart2 size={22} strokeWidth={1.6} className="mx-auto text-[color:var(--text-muted)] mb-3" />
            <p className="text-sm font-medium text-[color:var(--text-primary)]">No attempts yet</p>
            <p className="text-[13px] text-[color:var(--text-secondary)] mt-1">
              Analytics will populate after students submit this quiz.
            </p>
          </div>
        ) : (
          <>
            {/* Overview Stats — numbers only */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <StatsCard label="Total attempts" value={totalAttempts} />
              <StatsCard label="Average score" value={`${averageScore}%`} />
              <StatsCard label="Median score" value={`${medianScore}%`} />
              <StatsCard label="Std deviation" value={standardDeviation} />
            </div>

            {/* Score Distribution (main chart + peak accent) */}
            {histogramData.length > 0 && (
              <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-5 mb-6 items-start">
                <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-6">
                  <div className="flex items-center justify-between mb-5">
                    <h2 className="text-base font-medium text-[color:var(--text-primary)]">
                      Score distribution
                    </h2>
                    <span className="text-xs text-[color:var(--text-muted)]">
                      Peak band highlighted
                    </span>
                  </div>
                  <div className="h-[280px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={histogramData} barCategoryGap="24%">
                        <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="var(--border)" />
                        <XAxis
                          dataKey="range"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: "var(--text-muted)", fontFamily: "IBM Plex Mono, monospace" }}
                        />
                        <YAxis
                          allowDecimals={false}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 12, fill: "var(--text-muted)", fontFamily: "IBM Plex Mono, monospace" }}
                        />
                        <Tooltip
                          cursor={{ fill: "var(--bg-hover)", opacity: 0.6 }}
                          contentStyle={{
                            background: "var(--bg-card)",
                            border: "1px solid var(--border)",
                            borderRadius: 8,
                            fontSize: 12,
                            color: "var(--text-primary)",
                            fontFamily: "IBM Plex Mono, monospace",
                          }}
                        />
                        <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                          {histogramData.map((entry, i) => (
                            <Cell
                              key={i}
                              fill={entry.count === maxHistCount && maxHistCount > 0 ? "var(--accent)" : "var(--text-muted)"}
                              fillOpacity={entry.count === maxHistCount && maxHistCount > 0 ? 1 : 0.28}
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Insights column alongside main chart (varied layout) */}
                <div className="flex flex-col gap-4">
                  <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-5">
                    <h3 className="text-sm font-medium text-[color:var(--text-primary)] mb-3">Hardest questions</h3>
                    {(hardestQuestions || []).length === 0 ? (
                      <p className="text-xs text-[color:var(--text-muted)]">No data</p>
                    ) : (
                      <ul className="space-y-2.5">
                        {hardestQuestions.map((q) => (
                          <li key={q.questionId} className="flex items-center justify-between gap-3 text-xs">
                            <span className="text-[color:var(--text-secondary)] truncate">{q.questionText}</span>
                            <DiffBadge value={q.difficultyIndex} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-5">
                    <h3 className="text-sm font-medium text-[color:var(--text-primary)] mb-3">Easiest questions</h3>
                    {(easiestQuestions || []).length === 0 ? (
                      <p className="text-xs text-[color:var(--text-muted)]">No data</p>
                    ) : (
                      <ul className="space-y-2.5">
                        {easiestQuestions.map((q) => (
                          <li key={q.questionId} className="flex items-center justify-between gap-3 text-xs">
                            <span className="text-[color:var(--text-secondary)] truncate">{q.questionText}</span>
                            <DiffBadge value={q.difficultyIndex} />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-5">
                    <h3 className="text-sm font-medium text-[color:var(--text-primary)] mb-3">Poor discriminators</h3>
                    {(poorDiscriminators || []).length === 0 ? (
                      <p className="text-xs text-[color:var(--text-muted)]">
                        All questions discriminate well.
                      </p>
                    ) : (
                      <ul className="space-y-2.5">
                        {poorDiscriminators.map((q) => (
                          <li key={q.questionId} className="flex items-center justify-between gap-3 text-xs">
                            <span className="text-[color:var(--text-secondary)] truncate">{q.questionText}</span>
                            <span className="text-[color:var(--warning)] font-mono tabular font-medium">
                              {q.discriminationIndex?.toFixed(2)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Question-Level Table */}
            <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-6 mb-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-medium text-[color:var(--text-primary)]">Per-question breakdown</h2>
                <span className="text-xs text-[color:var(--text-muted)]">Select a row to inspect option spread</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-[color:var(--border)] text-[color:var(--text-muted)] text-xs font-medium">
                      <th className="text-left py-2.5 pr-4">#</th>
                      <th className="text-left py-2.5 pr-4">Question</th>
                      <th className="text-left py-2.5 pr-4">Type</th>
                      <th className="text-right py-2.5 pr-4">Marks</th>
                      <th className="text-right py-2.5 pr-4">Difficulty</th>
                      <th className="text-right py-2.5 pr-4">Discrimination</th>
                      <th className="text-right py-2.5 pr-4">Avg time</th>
                      <th className="text-right py-2.5">Attempts</th>
                    </tr>
                  </thead>
                  <tbody>
                    {qRows.map((q, i) => {
                      const active = selectedQuestion?.questionId === q.questionId;
                      return (
                        <tr
                          key={q.questionId}
                          onClick={() => setSelectedQuestion(q)}
                          className={`border-b border-[color:var(--border-light)] last:border-0 cursor-pointer transition-colors duration-150 ${
                            active ? "bg-[color:var(--accent-light)]" : "hover:bg-[color:var(--bg-hover)]/60"
                          }`}
                        >
                          <td className="py-3 pr-4 text-[color:var(--text-muted)] font-mono text-xs tabular">
                            {i + 1}
                          </td>
                          <td className="py-3 pr-4 text-[color:var(--text-primary)] max-w-[280px] truncate">
                            {q.questionText}
                          </td>
                          <td className="py-3 pr-4">
                            <span className="text-xs font-mono px-2 py-0.5 rounded-sm bg-[color:var(--bg-hover)] text-[color:var(--text-secondary)]">
                              {q.questionType?.replace("_", "/")}
                            </span>
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-[13px] tabular text-[color:var(--text-secondary)]">
                            {q.marks}
                          </td>
                          <td className="py-3 pr-4 text-right">
                            <DiffBadge value={q.difficultyIndex} />
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-[13px] tabular text-[color:var(--text-secondary)]">
                            {q.discriminationIndex?.toFixed(2) ?? "—"}
                          </td>
                          <td className="py-3 pr-4 text-right font-mono text-[13px] tabular text-[color:var(--text-secondary)]">
                            {q.averageTimeSeconds ? `${q.averageTimeSeconds.toFixed(0)}s` : "—"}
                          </td>
                          <td className="py-3 text-right font-mono text-[13px] tabular text-[color:var(--text-secondary)]">
                            {q.totalAttempts}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Question Detail Panel */}
            {selectedQuestion && (
              <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-6">
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div>
                    <h3 className="text-base font-medium text-[color:var(--text-primary)]">
                      {selectedQuestion.questionText}
                    </h3>
                    <p className="text-xs font-mono text-[color:var(--text-muted)] mt-1 tabular">
                      {selectedQuestion.questionType?.replace("_", " / ")} · {selectedQuestion.marks} marks · {selectedQuestion.totalAttempts} attempts
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedQuestion(null)}
                    className="w-8 h-8 rounded-lg border border-[color:var(--border)] bg-transparent flex items-center justify-center text-[color:var(--text-muted)] hover:text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)] cursor-pointer transition-colors duration-150"
                    aria-label="Close detail"
                  >
                    <FiX size={15} />
                  </button>
                </div>

                {selectedQuestion.optionDistribution &&
                  Object.keys(selectedQuestion.optionDistribution).length > 0 && (
                    <div className="mb-5">
                      <p className="text-xs font-medium text-[color:var(--text-secondary)] mb-3">
                        Option distribution
                      </p>
                      <div className="h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={Object.entries(selectedQuestion.optionDistribution).map(([opt, count]) => ({
                              option: opt,
                              count,
                            }))}
                            barCategoryGap="28%"
                          >
                            <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="var(--border)" />
                            <XAxis
                              dataKey="option"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 11, fill: "var(--text-muted)", fontFamily: "IBM Plex Mono, monospace" }}
                            />
                            <YAxis
                              allowDecimals={false}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 11, fill: "var(--text-muted)", fontFamily: "IBM Plex Mono, monospace" }}
                            />
                            <Tooltip
                              contentStyle={{
                                background: "var(--bg-card)",
                                border: "1px solid var(--border)",
                                borderRadius: 8,
                                fontSize: 12,
                                color: "var(--text-primary)",
                              }}
                            />
                            <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                              {Object.entries(selectedQuestion.optionDistribution).map(([opt], i) => {
                                const isCorrect =
                                  opt === selectedQuestion.correctOption ||
                                  (selectedQuestion.correctOptions || []).includes(opt);
                                return (
                                  <Cell
                                    key={i}
                                    fill={isCorrect ? "var(--success)" : "var(--text-muted)"}
                                    fillOpacity={isCorrect ? 0.9 : 0.3}
                                  />
                                );
                              })}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-[color:var(--text-muted)] mt-2">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-sm bg-[color:var(--success)]" /> Correct option
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-2.5 h-2.5 rounded-sm bg-[color:var(--text-muted)] opacity-40" /> Other options
                        </span>
                      </div>
                    </div>
                  )}

                {selectedQuestion.marksDistribution &&
                  Object.keys(selectedQuestion.marksDistribution).length > 0 && (
                    <div className="mb-5">
                      <p className="text-xs font-medium text-[color:var(--text-secondary)] mb-3">
                        Marks distribution
                      </p>
                      <div className="h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={Object.entries(selectedQuestion.marksDistribution).map(([marks, count]) => ({ marks, count }))}
                          >
                            <CartesianGrid strokeDasharray="2 4" vertical={false} stroke="var(--border)" />
                            <XAxis
                              dataKey="marks"
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 11, fill: "var(--text-muted)", fontFamily: "IBM Plex Mono, monospace" }}
                            />
                            <YAxis
                              allowDecimals={false}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fontSize: 11, fill: "var(--text-muted)", fontFamily: "IBM Plex Mono, monospace" }}
                            />
                            <Tooltip
                              contentStyle={{
                                background: "var(--bg-card)",
                                border: "1px solid var(--border)",
                                borderRadius: 8,
                                fontSize: 12,
                                color: "var(--text-primary)",
                              }}
                            />
                            <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  )}

                <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[color:var(--border-light)]">
                  <div>
                    <p className="text-xs text-[color:var(--text-muted)] mb-1">Difficulty index</p>
                    <p className="text-lg font-mono font-medium tabular text-[color:var(--text-primary)]">
                      {Math.round((selectedQuestion.difficultyIndex ?? 0) * 100)}%
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[color:var(--text-muted)] mb-1">Discrimination</p>
                    <p className="text-lg font-mono font-medium tabular text-[color:var(--text-primary)]">
                      {selectedQuestion.discriminationIndex?.toFixed(2) ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[color:var(--text-muted)] mb-1">Average time</p>
                    <p className="text-lg font-mono font-medium tabular text-[color:var(--text-primary)]">
                      {selectedQuestion.averageTimeSeconds ? `${selectedQuestion.averageTimeSeconds.toFixed(0)}s` : "—"}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
