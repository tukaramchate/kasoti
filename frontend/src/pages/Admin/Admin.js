import React, { useState, useEffect, useCallback } from "react";
import { adminAPI } from "../../api";
import { toast } from "react-toastify";
import {
  FiUsers,
  FiBookOpen,
  FiBarChart2,
  FiTrash2,
  FiChevronLeft,
  FiChevronRight,
  FiActivity,
  FiChevronDown,
  FiChevronUp,
} from "react-icons/fi";
import ConfirmDialog from "../../components/ConfirmDialog";
import StatsCard from "../../components/StatsCard";

const TABS = [
  { key: "stats", label: "Overview", icon: FiBarChart2 },
  { key: "users", label: "Users", icon: FiUsers },
  { key: "quizzes", label: "Quizzes", icon: FiBookOpen },
  { key: "attempts", label: "Attempts", icon: FiActivity },
];

const Admin = () => {
  const [tab, setTab] = useState("stats");

  const [stats, setStats] = useState(null);

  const [users, setUsers] = useState([]);
  const [userPage, setUserPage] = useState(0);
  const [userTotalPages, setUserTotalPages] = useState(0);
  const [roleFilter, setRoleFilter] = useState("ALL");

  const [quizzes, setQuizzes] = useState([]);
  const [quizPage, setQuizPage] = useState(0);
  const [quizTotalPages, setQuizTotalPages] = useState(0);

  const [attempts, setAttempts] = useState([]);
  const [attemptPage, setAttemptPage] = useState(0);
  const [attemptTotalPages, setAttemptTotalPages] = useState(0);

  const [expandedAttempt, setExpandedAttempt] = useState(null);
  const [attemptDetail, setAttemptDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [confirmDialog, setConfirmDialog] = useState({ open: false, title: '', message: '', onConfirm: null });

  const [usersLoading, setUsersLoading] = useState(false);
  const [quizzesLoading, setQuizzesLoading] = useState(false);
  const [attemptsLoading, setAttemptsLoading] = useState(false);

  const fetchStats = useCallback(async () => {
    try {
      const res = await adminAPI.getStats();
      setStats(res.data);
    } catch (error) {
      console.error("Error fetching admin stats:", error);
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = roleFilter === "ALL"
        ? await adminAPI.getUsers(userPage, 15)
        : await adminAPI.getUsersByRole(roleFilter, userPage, 15);
      const data = res.data;
      setUsers(data.content || data || []);
      setUserTotalPages(data.totalPages || 1);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to load users");
    } finally {
      setUsersLoading(false);
    }
  }, [userPage, roleFilter]);

  const fetchQuizzes = useCallback(async () => {
    setQuizzesLoading(true);
    try {
      const res = await adminAPI.getQuizzes(quizPage, 15);
      const data = res.data;
      setQuizzes(data.content || data || []);
      setQuizTotalPages(data.totalPages || 1);
    } catch (error) {
      console.error("Error fetching quizzes:", error);
      toast.error("Failed to load quizzes");
    } finally {
      setQuizzesLoading(false);
    }
  }, [quizPage]);

  const fetchAttempts = useCallback(async () => {
    setAttemptsLoading(true);
    try {
      const res = await adminAPI.getAttempts(attemptPage, 15);
      const data = res.data;
      setAttempts(data.content || data || []);
      setAttemptTotalPages(data.totalPages || 1);
    } catch (error) {
      console.error("Error fetching attempts:", error);
      toast.error("Failed to load attempts");
    } finally {
      setAttemptsLoading(false);
    }
  }, [attemptPage]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (tab === "users") fetchUsers();
  }, [tab, fetchUsers]);

  useEffect(() => {
    if (tab === "quizzes") fetchQuizzes();
  }, [tab, fetchQuizzes]);

  useEffect(() => {
    if (tab === "attempts") fetchAttempts();
  }, [tab, fetchAttempts]);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminAPI.updateUserRole(userId, newRole);
      toast.success("Role updated");
      fetchUsers();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update role");
    }
  };

  const handleDeleteUser = (userId, username) => {
    setConfirmDialog({
      open: true,
      title: 'Delete user',
      message: `Delete user "${username}"? This cannot be undone.`,
      onConfirm: async () => {
        try {
          await adminAPI.deleteUser(userId);
          toast.success("User deleted");
          fetchUsers();
          fetchStats();
        } catch (error) {
          toast.error(error.response?.data?.message || "Failed to delete user");
        }
      },
    });
  };

  const handleDeleteQuiz = (quizId, title) => {
    setConfirmDialog({
      open: true,
      title: 'Delete quiz',
      message: `Delete quiz "${title}"? This cannot be undone.`,
      onConfirm: async () => {
        try {
          await adminAPI.deleteQuiz(quizId);
          toast.success("Quiz deleted");
          fetchQuizzes();
          fetchStats();
        } catch (error) {
          toast.error(error.response?.data?.message || "Failed to delete quiz");
        }
      },
    });
  };

  const getStatusClass = (status) => {
    const s = (status || "DRAFT").toLowerCase();
    if (s === "published") return "bg-[color:var(--success-light)] text-[color:var(--success)]";
    if (s === "closed") return "bg-[color:var(--danger-light)] text-[color:var(--danger)]";
    return "bg-[color:var(--bg-hover)] text-[color:var(--text-secondary)]";
  };

  const paginationBtnClass = "inline-flex items-center gap-1 h-9 px-3 border border-[color:var(--border)] rounded-lg bg-[color:var(--bg-card)] text-[color:var(--text-secondary)] text-sm font-medium cursor-pointer transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed";

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6">
        <h1 className="text-[28px] font-medium tracking-[-0.02em] text-[color:var(--text-primary)] leading-tight">
          Admin
        </h1>
        <p className="text-sm text-[color:var(--text-secondary)] mt-1">
          Users, quizzes, and attempt records across Kasoti
        </p>
      </div>

      {/* Tab Bar */}
      <div className="inline-flex flex-wrap gap-1 mb-6 border-b border-[color:var(--border)] w-full">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              className={`inline-flex items-center gap-2 h-10 px-4 border-0 border-b-2 -mb-px text-sm font-medium cursor-pointer transition-colors duration-150 bg-transparent ${
                active
                  ? 'border-[color:var(--accent)] text-[color:var(--text-primary)]'
                  : 'border-transparent text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)]'
              }`}
              onClick={() => setTab(t.key)}
            >
              <Icon size={15} strokeWidth={1.6} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Overview Tab */}
      {tab === "stats" && (
        <div className="flex flex-col gap-6">
          <div>
            <h2 className="text-sm font-medium text-[color:var(--text-secondary)] mb-3">Accounts</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatsCard label="Total users" value={stats?.totalUsers || 0} />
              <StatsCard label="Students" value={stats?.totalStudents || 0} />
              <StatsCard label="Teachers" value={stats?.totalTeachers || 0} />
              <StatsCard label="Admins" value={stats?.totalAdmins || 0} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-5">
            <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-6">
              <h2 className="text-sm font-medium text-[color:var(--text-primary)] mb-4">Quizzes by status</h2>
              <div className="divide-y divide-[color:var(--border-light)]">
                {[
                  { label: "Total quizzes", value: stats?.totalQuizzes || 0 },
                  { label: "Published", value: stats?.publishedQuizzes || 0 },
                  { label: "Drafts", value: stats?.draftQuizzes || 0 },
                  { label: "Closed", value: stats?.closedQuizzes || 0 },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between py-3">
                    <span className="text-sm text-[color:var(--text-secondary)]">{row.label}</span>
                    <span className="font-mono text-base font-medium tabular text-[color:var(--text-primary)]">{row.value}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-6 flex flex-col justify-between">
              <span className="text-sm font-medium text-[color:var(--text-secondary)]">Total attempts</span>
              <span className="font-mono text-[44px] font-medium tabular leading-none text-[color:var(--accent)] my-6">
                {stats?.totalAttempts || 0}
              </span>
              <button
                onClick={() => setTab("attempts")}
                className="self-start text-xs font-medium text-[color:var(--text-secondary)] hover:text-[color:var(--text-primary)] bg-transparent border-none p-0 cursor-pointer inline-flex items-center gap-1"
              >
                Inspect attempts <FiChevronRight size={13} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {tab === "users" && (
        <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-5">
          <div className="mb-4 flex flex-wrap gap-1.5">
            {["ALL", "STUDENT", "TEACHER", "ADMIN"].map((r) => (
              <button
                key={r}
                className={`h-8 px-3 border rounded-lg text-xs font-medium cursor-pointer transition-colors duration-150 ${
                  roleFilter === r
                    ? 'bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-transparent'
                    : 'bg-transparent border-[color:var(--border)] text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]'
                }`}
                onClick={() => { setRoleFilter(r); setUserPage(0); }}
              >
                {r === "ALL" ? "All" : r.charAt(0) + r.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          {usersLoading ? (
            <div className="flex items-center justify-center min-h-[200px]">
              <div className="spinner w-7 h-7" />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      <th className="text-left py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">User</th>
                      <th className="text-left py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)] hidden md:table-cell">Email</th>
                      <th className="text-left py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)] hidden lg:table-cell">Phone</th>
                      <th className="text-left py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Role</th>
                      <th className="text-right py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)] hidden lg:table-cell">Joined</th>
                      <th className="text-right py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length === 0 ? (
                      <tr><td colSpan="6" className="text-center text-[color:var(--text-muted)] py-10">No users found</td></tr>
                    ) : (
                      users.map((u) => (
                        <tr key={u.id} className="hover:bg-[color:var(--bg-hover)]/50 transition-colors duration-150">
                          <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-[color:var(--text-primary)]">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-[color:var(--bg-hover)] border border-[color:var(--border)] text-[color:var(--text-primary)] flex items-center justify-center font-medium text-xs flex-shrink-0">
                                {(u.username || "?").charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <span className="font-medium block text-sm">{u.name || u.username}</span>
                                <span className="text-xs font-mono text-[color:var(--text-muted)] block">@{u.username}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-[color:var(--text-secondary)] text-[13px] hidden md:table-cell">{u.email}</td>
                          <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-[color:var(--text-muted)] font-mono text-xs tabular hidden lg:table-cell">{u.phone || '—'}</td>
                          <td className="py-3 px-3 border-b border-[color:var(--border-light)]">
                            <select
                              className="py-1 px-2 border border-[color:var(--border)] rounded-md bg-[color:var(--bg-input)] text-[color:var(--text-primary)] text-xs cursor-pointer outline-none focus:border-[color:var(--accent)]"
                              value={u.role}
                              onChange={(e) => handleRoleChange(u.id, e.target.value)}
                            >
                              <option value="STUDENT">Student</option>
                              <option value="TEACHER">Teacher</option>
                              <option value="ADMIN">Admin</option>
                            </select>
                          </td>
                          <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-right text-[color:var(--text-muted)] font-mono text-xs tabular hidden lg:table-cell">
                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                          </td>
                          <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-right">
                            <button
                              className="bg-transparent border border-[color:var(--border)] rounded-md p-1.5 text-[color:var(--text-muted)] cursor-pointer inline-flex items-center transition-colors duration-150 hover:text-[color:var(--danger)] hover:border-[color:var(--danger)] hover:bg-[color:var(--danger-light)]"
                              onClick={() => handleDeleteUser(u.id, u.username)}
                              title="Delete user"
                              aria-label="Delete user"
                            >
                              <FiTrash2 size={14} strokeWidth={1.6} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {userTotalPages > 1 && (
                <div className="flex justify-center items-center gap-3 pt-4">
                  <button className={paginationBtnClass} onClick={() => setUserPage((p) => Math.max(0, p - 1))} disabled={userPage === 0}>
                    <FiChevronLeft size={15} /> Prev
                  </button>
                  <span className="font-mono text-xs tabular text-[color:var(--text-muted)]">
                    {userPage + 1} / {userTotalPages}
                  </span>
                  <button className={paginationBtnClass} onClick={() => setUserPage((p) => Math.min(userTotalPages - 1, p + 1))} disabled={userPage >= userTotalPages - 1}>
                    Next <FiChevronRight size={15} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Quizzes Tab */}
      {tab === "quizzes" && (
        <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-5">
          {quizzesLoading ? (
            <div className="flex items-center justify-center min-h-[200px]">
              <div className="spinner w-7 h-7" />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      <th className="text-left py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Quiz</th>
                      <th className="text-left py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)] hidden md:table-cell">Creator</th>
                      <th className="text-left py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Status</th>
                      <th className="text-right py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Questions</th>
                      <th className="text-right py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quizzes.length === 0 ? (
                      <tr><td colSpan="5" className="text-center text-[color:var(--text-muted)] py-10">No quizzes found</td></tr>
                    ) : (
                      quizzes.map((q) => (
                        <tr key={q.id} className="hover:bg-[color:var(--bg-hover)]/50 transition-colors duration-150">
                          <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-[color:var(--text-primary)]">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-medium">{q.title}</span>
                              <span className="text-xs text-[color:var(--text-muted)]">{q.category}</span>
                            </div>
                          </td>
                          <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-[color:var(--text-secondary)] hidden md:table-cell">
                            {q.creatorUsername || q.createdBy?.username || "—"}
                          </td>
                          <td className="py-3 px-3 border-b border-[color:var(--border-light)]">
                            <span className={`inline-block py-0.5 px-2 rounded-md text-xs font-medium ${getStatusClass(q.status)}`}>
                              {(q.status || "DRAFT").charAt(0) + (q.status || "DRAFT").slice(1).toLowerCase()}
                            </span>
                          </td>
                          <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-right font-mono text-[13px] tabular text-[color:var(--text-primary)]">
                            {q.questionCount || q.questions?.length || 0}
                          </td>
                          <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-right">
                            <button
                              className="bg-transparent border border-[color:var(--border)] rounded-md p-1.5 text-[color:var(--text-muted)] cursor-pointer inline-flex items-center transition-colors duration-150 hover:text-[color:var(--danger)] hover:border-[color:var(--danger)] hover:bg-[color:var(--danger-light)]"
                              onClick={() => handleDeleteQuiz(q.id, q.title)}
                              title="Delete quiz"
                              aria-label="Delete quiz"
                            >
                              <FiTrash2 size={14} strokeWidth={1.6} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {quizTotalPages > 1 && (
                <div className="flex justify-center items-center gap-3 pt-4">
                  <button className={paginationBtnClass} onClick={() => setQuizPage((p) => Math.max(0, p - 1))} disabled={quizPage === 0}>
                    <FiChevronLeft size={15} /> Prev
                  </button>
                  <span className="font-mono text-xs tabular text-[color:var(--text-muted)]">
                    {quizPage + 1} / {quizTotalPages}
                  </span>
                  <button className={paginationBtnClass} onClick={() => setQuizPage((p) => Math.min(quizTotalPages - 1, p + 1))} disabled={quizPage >= quizTotalPages - 1}>
                    Next <FiChevronRight size={15} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Attempts Tab */}
      {tab === "attempts" && (
        <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-5">
          {attemptsLoading ? (
            <div className="flex items-center justify-center min-h-[200px]">
              <div className="spinner w-7 h-7" />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr>
                      <th className="text-left py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Student</th>
                      <th className="text-left py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)]">Quiz</th>
                      <th className="text-right py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)] hidden md:table-cell">Score</th>
                      <th className="text-right py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)] hidden md:table-cell">Marks</th>
                      <th className="text-right py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)] hidden md:table-cell">Correct</th>
                      <th className="text-right py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)] hidden lg:table-cell">Time</th>
                      <th className="text-right py-2.5 px-3 font-medium text-xs text-[color:var(--text-muted)] border-b border-[color:var(--border)] hidden lg:table-cell">Date</th>
                      <th className="w-10 border-b border-[color:var(--border)]" />
                    </tr>
                  </thead>
                  <tbody>
                    {attempts.length === 0 ? (
                      <tr><td colSpan="8" className="text-center text-[color:var(--text-muted)] py-10">No attempts found</td></tr>
                    ) : (
                      attempts.map((a) => (
                        <React.Fragment key={a.attemptId}>
                          <tr
                            className="hover:bg-[color:var(--bg-hover)]/50 cursor-pointer transition-colors duration-150"
                            onClick={async () => {
                              if (expandedAttempt === a.attemptId) {
                                setExpandedAttempt(null);
                                setAttemptDetail(null);
                              } else {
                                setExpandedAttempt(a.attemptId);
                                setDetailLoading(true);
                                try {
                                  const res = await adminAPI.getAttemptById(a.attemptId);
                                  setAttemptDetail(res.data);
                                } catch {
                                  setAttemptDetail(null);
                                } finally {
                                  setDetailLoading(false);
                                }
                              }
                            }}
                          >
                            <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-[color:var(--text-primary)]">
                              <span className="font-mono text-xs">@{a.username}</span>
                            </td>
                            <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-[color:var(--text-primary)] text-[13px]">
                              {a.quizTitle}
                            </td>
                            <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-right hidden md:table-cell">
                              <span className={`inline-block py-0.5 px-2 rounded-md text-xs font-mono font-medium tabular ${a.score >= 60 ? 'bg-[color:var(--success-light)] text-[color:var(--success)]' : 'bg-[color:var(--danger-light)] text-[color:var(--danger)]'}`}>
                                {a.score}%
                              </span>
                            </td>
                            <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-right font-mono text-xs tabular text-[color:var(--text-secondary)] hidden md:table-cell">
                              {a.marksObtained ?? '—'}/{a.totalMarks ?? '—'}
                            </td>
                            <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-right font-mono text-xs tabular text-[color:var(--text-secondary)] hidden md:table-cell">
                              {a.correctAnswers}/{a.totalQuestions}
                            </td>
                            <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-right font-mono text-xs tabular text-[color:var(--text-secondary)] hidden lg:table-cell">
                              {a.timeTakenSeconds ? `${Math.floor(a.timeTakenSeconds / 60)}m ${a.timeTakenSeconds % 60}s` : "—"}
                            </td>
                            <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-right font-mono text-xs tabular text-[color:var(--text-muted)] hidden lg:table-cell">
                              {a.attemptedAt ? new Date(a.attemptedAt).toLocaleDateString() : "—"}
                            </td>
                            <td className="py-3 px-3 border-b border-[color:var(--border-light)] text-right text-[color:var(--text-muted)]">
                              {expandedAttempt === a.attemptId ? <FiChevronUp size={15} /> : <FiChevronDown size={15} />}
                            </td>
                          </tr>
                          {expandedAttempt === a.attemptId && (
                            <tr>
                              <td colSpan="8" className="p-0">
                                <div className="bg-[color:var(--bg-primary)] border-b border-[color:var(--border)] px-5 py-4">
                                  {detailLoading ? (
                                    <div className="flex items-center justify-center py-4">
                                      <div className="spinner w-6 h-6" />
                                    </div>
                                  ) : attemptDetail?.answers?.length > 0 ? (
                                    <div className="flex flex-col gap-2">
                                      <h4 className="text-xs font-medium text-[color:var(--text-secondary)] mb-1">Answer details</h4>
                                      {attemptDetail.answers.map((ans, idx) => {
                                        const qType = ans.questionType || 'MCQ';
                                        return (
                                          <div
                                            key={idx}
                                            className={`flex flex-col gap-1 py-2.5 px-3 rounded-lg border text-[13px] ${
                                              ans.isCorrect == null
                                                ? 'border-[color:var(--border)] bg-[color:var(--bg-card)]'
                                                : ans.isCorrect
                                                ? 'border-[color:var(--success)]/30 bg-[color:var(--success-light)]'
                                                : 'border-[color:var(--danger)]/30 bg-[color:var(--danger-light)]'
                                            }`}
                                          >
                                            <span className="font-medium text-[color:var(--text-primary)]">
                                              Q{idx + 1}: {ans.questionText}{" "}
                                              <span className="text-[11px] font-mono text-[color:var(--text-muted)]">
                                                ({qType.replace('_', '/')})
                                              </span>
                                            </span>
                                            <div className="flex flex-wrap gap-4 text-xs text-[color:var(--text-secondary)] font-mono tabular">
                                              {qType === 'DESCRIPTIVE' ? (
                                                <>
                                                  <span className="font-sans">Answer: <strong className="font-medium text-[color:var(--text-primary)]">{ans.textAnswer || 'None'}</strong></span>
                                                  <span>{ans.isCorrect == null ? 'Pending review' : `${ans.marksObtained}/${ans.maxMarks}`}</span>
                                                </>
                                              ) : qType === 'MSQ' ? (
                                                <>
                                                  <span>Selected: {(ans.selectedOptions || []).join(', ') || 'None'}</span>
                                                  <span>Correct: {(ans.correctOptions || []).join(', ')}</span>
                                                  <span>{ans.marksObtained}/{ans.maxMarks}</span>
                                                </>
                                              ) : (
                                                <>
                                                  <span>Selected: {ans.selectedOption || 'None'}</span>
                                                  <span>Correct: {ans.correctOption}</span>
                                                  <span>{ans.marksObtained}/{ans.maxMarks}</span>
                                                </>
                                              )}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <p className="text-[color:var(--text-muted)] text-sm">No answer details available.</p>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {attemptTotalPages > 1 && (
                <div className="flex justify-center items-center gap-3 pt-4">
                  <button className={paginationBtnClass} onClick={() => setAttemptPage((p) => Math.max(0, p - 1))} disabled={attemptPage === 0}>
                    <FiChevronLeft size={15} /> Prev
                  </button>
                  <span className="font-mono text-xs tabular text-[color:var(--text-muted)]">
                    {attemptPage + 1} / {attemptTotalPages}
                  </span>
                  <button className={paginationBtnClass} onClick={() => setAttemptPage((p) => Math.min(attemptTotalPages - 1, p + 1))} disabled={attemptPage >= attemptTotalPages - 1}>
                    Next <FiChevronRight size={15} />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDialog.open}
        title={confirmDialog.title}
        message={confirmDialog.message}
        variant="danger"
        onConfirm={() => { confirmDialog.onConfirm?.(); setConfirmDialog(d => ({ ...d, open: false })); }}
        onCancel={() => setConfirmDialog(d => ({ ...d, open: false }))}
      />
    </div>
  );
};

export default Admin;
