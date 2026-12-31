import React, { useState, useEffect, useCallback } from "react";
import { dashboardAPI, quizAPI } from "../../api";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import { AnimatePresence, motion } from "framer-motion";
import { FiBarChart2, FiChevronRight, FiX, FiPieChart, FiPlus } from "react-icons/fi";
import { formatTime, getScoreClass } from "../../utils/styles";
import StatsCard from "../../components/StatsCard";

const getStatusClass = (status) => {
  const s = (status || "DRAFT").toLowerCase();
  if (s === "published") return "bg-[color:var(--success-light)] text-[color:var(--success)]";
  if (s === "closed") return "bg-[color:var(--danger-light)] text-[color:var(--danger)]";
  return "bg-[color:var(--bg-hover)] text-[color:var(--text-secondary)]";
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentAttempts, setRecentAttempts] = useState([]);
  const [quizStats, setQuizStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedQuizStats, setSelectedQuizStats] = useState(null);
  const [statsModalLoading, setStatsModalLoading] = useState(false);

  const fetchDashboardData = useCallback(async () => {
    try {
      const [statsRes, attemptsRes, quizzesRes] = await Promise.all([
        dashboardAPI.getStats(),
        dashboardAPI.getRecentAttempts(10),
        dashboardAPI.getQuizzes(0, 5),
      ]);
      setStats(statsRes.data);
      setRecentAttempts(attemptsRes.data || []);
      setQuizStats(quizzesRes.data?.content || quizzesRes.data || []);
    } catch (error) {
      console.error("Error fetching dashboard:", error);
      toast.error("Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleViewQuizStats = async (quizId) => {
    setStatsModalLoading(true);
    try {
      const res = await dashboardAPI.getQuizStats(quizId);
      setSelectedQuizStats(res.data);
    } catch {
      toast.error("Failed to load quiz stats");
    } finally {
      setStatsModalLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col items-center justify-center min-h-[320px] gap-3">
          <div className="spinner w-8 h-8" />
          <span className="text-[color:var(--text-muted)] text-sm">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-[28px] font-medium tracking-[-0.02em] text-[color:var(--text-primary)] leading-tight">
            Teacher dashboard
          </h1>
          <p className="text-sm text-[color:var(--text-secondary)] mt-1">
            Quiz status, student attempts, and score averages
          </p>
        </div>
        <Link
          to="/addQuiz"
          className="inline-flex items-center justify-center gap-2 h-10 px-4 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] rounded-lg font-medium text-sm no-underline transition-colors duration-150 hover:bg-[color:var(--btn-primary-bg-hover)] shrink-0"
        >
          <FiPlus size={16} strokeWidth={1.8} />
          Create quiz
        </Link>
      </div>

      {/* Stats Grid — numbers only */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatsCard label="Total quizzes" value={stats?.totalQuizzes || 0} />
        <StatsCard label="Published" value={stats?.publishedQuizzes || 0} />
        <StatsCard label="Total attempts" value={stats?.totalAttempts || 0} />
        <StatsCard
          label="Average score"
          value={stats?.averageScore != null ? `${Math.round(stats.averageScore)}%` : "—"}
        />
      </div>

      <div className="flex items-center gap-6 px-1 mb-8 text-[13px] text-[color:var(--text-secondary)] tabular">
        <span>
          Drafts <strong className="font-medium text-[color:var(--text-primary)] ml-1 font-mono">{stats?.draftQuizzes || 0}</strong>
        </span>
        <span>
          Closed <strong className="font-medium text-[color:var(--text-primary)] ml-1 font-mono">{stats?.closedQuizzes || 0}</strong>
        </span>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-5 items-start">
        {/* Quizzes Table */}
        <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-5">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-base font-medium text-[color:var(--text-primary)]">My quizzes</h2>
            <Link
              to="/home"
              className="text-[13px] text-[color:var(--text-secondary)] no-underline font-medium inline-flex items-center gap-1 hover:text-[color:var(--text-primary)]"
            >
              See all <FiChevronRight size={14} />
            </Link>
          </div>

          <div className="overflow-x-auto">
            {quizStats.length === 0 ? (
              <p className="text-center text-[color:var(--text-muted)] py-10 text-sm">
                No quizzes created yet.
              </p>
            ) : (
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="text-left py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Quiz</th>
                    <th className="text-left py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Status</th>
                    <th className="text-right py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Attempts</th>
                    <th className="text-right py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {quizStats.map((quiz) => (
                    <tr
                      key={quiz.id}
                      className="hover:bg-[color:var(--bg-hover)]/60 transition-colors duration-150"
                    >
                      <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-[color:var(--text-primary)]">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium text-sm">{quiz.title}</span>
                          <span className="text-xs text-[color:var(--text-muted)]">{quiz.category}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 border-b border-[color:var(--border-light)]">
                        <select
                          className={`inline-block py-1 px-2 rounded-md text-xs font-medium cursor-pointer outline-none border border-transparent focus:border-[color:var(--accent)] ${getStatusClass(quiz.status)}`}
                          value={quiz.status || "DRAFT"}
                          onChange={async (e) => {
                            try {
                              await quizAPI.updateStatus(quiz.id, e.target.value);
                              toast.success("Quiz status updated");
                              fetchDashboardData();
                            } catch (err) {
                              toast.error(err.response?.data?.message || "Failed to update status");
                            }
                          }}
                        >
                          <option value="DRAFT" className="bg-[color:var(--bg-card)] text-[color:var(--text-primary)]">Draft</option>
                          <option value="PUBLISHED" className="bg-[color:var(--bg-card)] text-[color:var(--text-primary)]">Published</option>
                          <option value="CLOSED" className="bg-[color:var(--bg-card)] text-[color:var(--text-primary)]">Closed</option>
                        </select>
                      </td>
                      <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-right text-[color:var(--text-primary)] font-mono text-[13px] tabular">
                        {quiz.totalAttempts || quiz.attemptCount || 0}
                      </td>
                      <td className="py-3 px-3 border-b border-[color:var(--border-light)]">
                        <div className="flex justify-end gap-1.5">
                          <button
                            className="h-8 px-2.5 bg-transparent border border-[color:var(--border)] rounded-md text-xs text-[color:var(--text-secondary)] cursor-pointer inline-flex items-center gap-1 font-medium transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]"
                            onClick={() => handleViewQuizStats(quiz.id)}
                          >
                            <FiBarChart2 size={12} strokeWidth={1.6} /> Stats
                          </button>
                          <button
                            className="h-8 px-2.5 bg-transparent border border-[color:var(--border)] rounded-md text-xs text-[color:var(--text-secondary)] cursor-pointer inline-flex items-center gap-1 font-medium transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]"
                            onClick={() => navigate(`/quiz/${quiz.id}/analytics`)}
                          >
                            <FiPieChart size={12} strokeWidth={1.6} /> Analytics
                          </button>
                          <button
                            className="h-8 px-2.5 bg-transparent border border-[color:var(--border)] rounded-md text-xs text-[color:var(--text-primary)] cursor-pointer inline-flex items-center gap-0.5 font-medium transition-colors duration-150 hover:bg-[color:var(--bg-hover)]"
                            onClick={() => navigate(`/quiz/${quiz.id}/students`)}
                          >
                            Students <FiChevronRight size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-5">
          <h2 className="text-base font-medium text-[color:var(--text-primary)] mb-4">Recent attempts</h2>

          <div className="flex flex-col">
            {recentAttempts.length === 0 ? (
              <p className="text-center text-[color:var(--text-muted)] py-10 text-sm">
                No attempts yet.
              </p>
            ) : (
              recentAttempts.map((attempt, idx) => (
                <div
                  key={attempt.id || idx}
                  className="flex items-center gap-3 py-3 border-b border-[color:var(--border-light)] last:border-b-0"
                >
                  <div className="w-8 h-8 rounded-full bg-[color:var(--bg-hover)] border border-[color:var(--border)] text-[color:var(--text-primary)] flex items-center justify-center font-medium text-xs flex-shrink-0">
                    {(attempt.username || "?").charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 flex flex-col min-w-0">
                    <span className="font-medium text-sm text-[color:var(--text-primary)] truncate">
                      {attempt.username || "Student"}
                    </span>
                    <span className="text-xs text-[color:var(--text-muted)] truncate font-mono tabular">
                      {attempt.quizTitle || "Quiz"} · {formatTime(attempt.timeTakenSeconds)}
                    </span>
                  </div>
                  <div className={`py-0.5 px-2 rounded-md text-xs font-mono font-medium tabular flex-shrink-0 ${getScoreClass(attempt.score)}`}>
                    {attempt.score}%
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quiz Stats Modal */}
      <AnimatePresence>
        {(selectedQuizStats || statsModalLoading) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => !statsModalLoading && setSelectedQuizStats(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-2xl w-full max-w-[480px] p-6 shadow-float max-h-[80vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {statsModalLoading ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3">
                  <div className="spinner w-7 h-7" />
                  <span className="text-sm text-[color:var(--text-muted)]">Loading stats...</span>
                </div>
              ) : (
                selectedQuizStats && (
                  <>
                    <div className="flex justify-between items-start gap-4 mb-6">
                      <div>
                        <h3 className="text-lg font-medium text-[color:var(--text-primary)] mb-0.5">
                          {selectedQuizStats.quizTitle || "Quiz stats"}
                        </h3>
                        <p className="text-xs text-[color:var(--text-muted)]">Summary across all attempts</p>
                      </div>
                      <button
                        onClick={() => setSelectedQuizStats(null)}
                        className="w-8 h-8 rounded-lg border border-[color:var(--border)] bg-transparent flex items-center justify-center text-[color:var(--text-muted)] hover:text-[color:var(--text-primary)] hover:bg-[color:var(--bg-hover)] cursor-pointer transition-colors duration-150"
                        aria-label="Close"
                      >
                        <FiX size={15} />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-4">
                      {[
                        { label: "Total attempts", value: selectedQuizStats.totalAttempts || 0 },
                        { label: "Average score", value: selectedQuizStats.averageScore != null ? `${Math.round(selectedQuizStats.averageScore)}%` : "—" },
                        { label: "Highest", value: selectedQuizStats.highestScore != null ? `${selectedQuizStats.highestScore}%` : "—" },
                        { label: "Lowest", value: selectedQuizStats.lowestScore != null ? `${selectedQuizStats.lowestScore}%` : "—" },
                        ...(selectedQuizStats.passRate != null
                          ? [{ label: "Pass rate", value: `${Math.round(selectedQuizStats.passRate)}%` }]
                          : []),
                        ...(selectedQuizStats.averageTimeTaken != null
                          ? [{ label: "Average time", value: formatTime(selectedQuizStats.averageTimeTaken) }]
                          : []),
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="bg-[color:var(--bg-primary)] rounded-xl p-4 border border-[color:var(--border)]"
                        >
                          <div className="text-xs text-[color:var(--text-secondary)] mb-1.5">{item.label}</div>
                          <div className="text-2xl font-medium text-[color:var(--text-primary)] font-mono tabular leading-none">
                            {item.value}
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => setSelectedQuizStats(null)}
                      className="w-full h-10 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-none rounded-lg text-sm font-medium cursor-pointer transition-colors duration-150 hover:bg-[color:var(--btn-primary-bg-hover)]"
                    >
                      Close
                    </button>
                  </>
                )
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
