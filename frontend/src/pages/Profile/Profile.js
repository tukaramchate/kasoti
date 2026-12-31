import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/UserContext";
import { quizAPI, profileAPI } from "../../api";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import PageHeader from "../../components/PageHeader";
import LoadingSpinner from "../../components/LoadingSpinner";
import PasswordInput from "../../components/PasswordInput";
import StatsCard from "../../components/StatsCard";
import { FiEdit2, FiLock, FiSave, FiX, FiChevronLeft, FiChevronRight } from "react-icons/fi";
import { inputStyles, getScoreTextClass } from "../../utils/styles";

const Profile = () => {
    const { user, setUser } = useAuth();
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [attemptPage, setAttemptPage] = useState(0);
    const [attemptTotalPages, setAttemptTotalPages] = useState(0);
    const [editing, setEditing] = useState(false);
    const [editName, setEditName] = useState("");
    const [editEmail, setEditEmail] = useState("");
    const [editPhone, setEditPhone] = useState("");
    const [saving, setSaving] = useState(false);
    const [showPasswordForm, setShowPasswordForm] = useState(false);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [changingPassword, setChangingPassword] = useState(false);

    const currentUser = user?.user;
    const isTeacher = currentUser?.role === "TEACHER" || currentUser?.is_teacher;

    const fetchProfileData = useCallback(async () => {
        try {
            const profileRes = await profileAPI.getProfile();
            setUser((prev) => ({ ...prev, user: { ...prev?.user, ...profileRes.data } }));
            if (isTeacher) {
                const response = await quizAPI.getMyQuizzes();
                setData(response.data);
            } else {
                const response = await profileAPI.getAttemptsPaginated(attemptPage, 10);
                const d = response.data;
                setData(d.content ? d.content : (d || []));
                setAttemptTotalPages(d.totalPages || 1);
            }
        } catch (error) {
            console.error("Error fetching profile data:", error);
        } finally {
            setLoading(false);
        }
    }, [isTeacher, attemptPage, setUser]);

    useEffect(() => {
        fetchProfileData();
    }, [fetchProfileData]);

    const startEditing = () => {
        setEditName(currentUser?.name || "");
        setEditEmail(currentUser?.email || "");
        setEditPhone(currentUser?.phone ? String(currentUser.phone) : "");
        setEditing(true);
    };

    const handleSaveProfile = async () => {
        if (!editName.trim() || editName.length < 2) { toast.error("Name must be at least 2 characters"); return; }
        if (!editEmail.trim() || !editEmail.includes("@")) { toast.error("Please enter a valid email"); return; }
        setSaving(true);
        try {
            const response = await profileAPI.updateProfile({
                name: editName.trim(),
                email: editEmail.trim(),
                phone: editPhone ? editPhone.trim() : null,
            });
            setUser({ ...user, user: { ...currentUser, ...response.data } });
            setEditing(false);
            toast.success("Profile updated");
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to update profile");
        } finally {
            setSaving(false);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        if (!currentPassword) { toast.error("Enter your current password"); return; }
        if (newPassword.length < 8) { toast.error("New password must be at least 8 characters"); return; }
        if (newPassword !== confirmPassword) { toast.error("Passwords do not match"); return; }
        setChangingPassword(true);
        try {
            const response = await profileAPI.changePassword(currentPassword, newPassword);
            if (response.data?.token) {
                setUser((prev) => ({ ...prev, token: response.data.token }));
            }
            toast.success("Password changed");
            setShowPasswordForm(false);
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to change password");
        } finally {
            setChangingPassword(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[color:var(--bg-primary)] p-4 sm:p-6 max-w-[880px] mx-auto">
                <LoadingSpinner />
            </div>
        );
    }

    const safeData = data || [];
    const totalItems = safeData.length;
    const secondaryStat = isTeacher
        ? safeData.reduce((acc, quiz) => acc + (quiz.questionCount || quiz.questions?.length || 0), 0)
        : totalItems > 0 ? Math.round(safeData.reduce((acc, s) => acc + (s.score || 0), 0) / totalItems) : 0;
    const tertiaryStat = isTeacher ? null : safeData.filter((s) => s.score >= 80).length;

    return (
        <div className="min-h-screen bg-[color:var(--bg-primary)] px-4 sm:px-6 py-8">
            <div className="max-w-[880px] mx-auto">
                <PageHeader title="Profile" />

                {/* Account Card */}
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-6 mb-5 text-center sm:text-left">
                    <div className="w-16 h-16 bg-[color:var(--bg-hover)] border border-[color:var(--border)] rounded-full flex items-center justify-center text-[color:var(--text-primary)] text-2xl font-medium flex-shrink-0">
                        {currentUser?.username?.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                        {editing ? (
                            <div className="flex flex-col gap-3">
                                <div className="flex flex-col gap-2">
                                    <input type="text" className={inputStyles} placeholder="Full name" value={editName} onChange={(e) => setEditName(e.target.value)} />
                                    <input type="email" className={inputStyles} placeholder="Email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} />
                                    <input type="tel" className={inputStyles} placeholder="Phone (optional)" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} />
                                </div>
                                <div className="flex gap-2 justify-center sm:justify-start">
                                    <button
                                        className="inline-flex items-center gap-1.5 h-9 px-4 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-none rounded-lg font-sans text-sm font-medium cursor-pointer transition-colors duration-150 hover:bg-[color:var(--btn-primary-bg-hover)] disabled:opacity-50"
                                        onClick={handleSaveProfile}
                                        disabled={saving}
                                    >
                                        <FiSave size={14} /> {saving ? "Saving..." : "Save"}
                                    </button>
                                    <button
                                        className="inline-flex items-center gap-1.5 h-9 px-4 bg-transparent text-[color:var(--text-secondary)] border border-[color:var(--border)] rounded-lg font-sans text-sm font-medium cursor-pointer transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]"
                                        onClick={() => setEditing(false)}
                                    >
                                        <FiX size={14} /> Cancel
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <>
                                <h2 className="text-xl font-medium text-[color:var(--text-primary)] mb-0.5">
                                    {currentUser?.name || currentUser?.username}
                                </h2>
                                <div className="text-[color:var(--text-secondary)] text-sm mb-1">
                                    {currentUser?.email || "—"}
                                </div>
                                {currentUser?.phone && (
                                    <div className="text-[color:var(--text-muted)] text-[13px] font-mono tabular mb-2">
                                        {currentUser.phone}
                                    </div>
                                )}
                                <span className="inline-block mt-1 py-0.5 px-2.5 bg-[color:var(--bg-hover)] text-[color:var(--text-secondary)] rounded-md text-xs font-medium">
                                    {isTeacher ? "Teacher" : "Student"}
                                </span>
                            </>
                        )}
                    </div>
                    {!editing && (
                        <div className="flex gap-2 flex-shrink-0">
                            <button
                                className="w-9 h-9 bg-transparent border border-[color:var(--border)] rounded-lg cursor-pointer text-[color:var(--text-secondary)] flex items-center justify-center transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]"
                                onClick={startEditing}
                                title="Edit profile"
                                aria-label="Edit profile"
                            >
                                <FiEdit2 size={15} strokeWidth={1.6} />
                            </button>
                            <button
                                className="w-9 h-9 bg-transparent border border-[color:var(--border)] rounded-lg cursor-pointer text-[color:var(--text-secondary)] flex items-center justify-center transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]"
                                onClick={() => setShowPasswordForm(!showPasswordForm)}
                                title="Change password"
                                aria-label="Change password"
                            >
                                <FiLock size={15} strokeWidth={1.6} />
                            </button>
                        </div>
                    )}
                </div>

                {/* Change Password Form */}
                {showPasswordForm && (
                    <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-6 mb-5">
                        <h3 className="text-base font-medium text-[color:var(--text-primary)] mb-4">Change password</h3>
                        <form className="flex flex-col gap-3 max-w-md" onSubmit={handleChangePassword}>
                            <PasswordInput className={inputStyles} placeholder="Current password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                            <PasswordInput className={inputStyles} placeholder="New password (at least 8 characters)" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                            <PasswordInput className={inputStyles} placeholder="Confirm new password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                            <div className="flex gap-2 mt-1">
                                <button
                                    type="submit"
                                    className="inline-flex items-center gap-1.5 h-9 px-4 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-none rounded-lg font-sans text-sm font-medium cursor-pointer transition-colors duration-150 hover:bg-[color:var(--btn-primary-bg-hover)] disabled:opacity-50"
                                    disabled={changingPassword}
                                >
                                    <FiSave size={14} /> {changingPassword ? "Saving..." : "Update password"}
                                </button>
                                <button
                                    type="button"
                                    className="inline-flex items-center gap-1.5 h-9 px-4 bg-transparent text-[color:var(--text-secondary)] border border-[color:var(--border)] rounded-lg font-sans text-sm font-medium cursor-pointer transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]"
                                    onClick={() => { setShowPasswordForm(false); setCurrentPassword(""); setNewPassword(""); setConfirmPassword(""); }}
                                >
                                    <FiX size={14} /> Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Stats */}
                <div className={`grid grid-cols-1 ${isTeacher ? "sm:grid-cols-2" : "sm:grid-cols-3"} gap-4 mb-5`}>
                    <StatsCard label={isTeacher ? "Quizzes created" : "Quizzes taken"} value={totalItems} />
                    <StatsCard
                        label={isTeacher ? "Total questions" : "Average score"}
                        value={`${secondaryStat}${!isTeacher ? "%" : ""}`}
                    />
                    {!isTeacher && <StatsCard label="Scores 80%+" value={tertiaryStat} />}
                </div>

                {/* Activity List */}
                <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-6">
                    <h3 className="text-base font-medium text-[color:var(--text-primary)] mb-4">
                        {isTeacher ? "My quizzes" : "Recent attempts"}
                    </h3>

                    <div className="flex flex-col">
                        {safeData.length === 0 ? (
                            <p className="text-center py-10 text-[color:var(--text-muted)] text-sm">No activity yet.</p>
                        ) : (
                            safeData.map((item, index) => (
                                <div
                                    key={item.id || index}
                                    className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 py-3.5 border-b border-[color:var(--border-light)] last:border-b-0 ${isTeacher ? "cursor-pointer hover:bg-[color:var(--bg-hover)]/40 -mx-2 px-2 rounded-lg transition-colors duration-150" : ""}`}
                                    onClick={() => isTeacher && navigate(`/quiz/${item.id}/students`)}
                                >
                                    <div className="min-w-0">
                                        <h4 className="text-sm font-medium text-[color:var(--text-primary)] mb-0.5 truncate">
                                            {item.title || item.quizTitle || item.quiz?.title || "Untitled quiz"}
                                        </h4>
                                        <div className="text-xs text-[color:var(--text-muted)] font-mono tabular">
                                            {isTeacher ? (
                                                <div className="flex items-center gap-2 mt-1" onClick={(e) => e.stopPropagation()}>
                                                    <span>{item.questionCount || item.questions?.length || 0} questions</span>
                                                    <select
                                                        className="bg-[color:var(--bg-input)] border border-[color:var(--border)] rounded-md text-xs px-2 py-0.5 outline-none cursor-pointer font-sans text-[color:var(--text-secondary)] focus:border-[color:var(--accent)]"
                                                        value={item.status || "DRAFT"}
                                                        onChange={async (e) => {
                                                            try {
                                                                await quizAPI.updateStatus(item.id, e.target.value);
                                                                toast.success("Quiz status updated");
                                                                fetchProfileData();
                                                            } catch (err) {
                                                                toast.error(err.response?.data?.message || "Failed to update status");
                                                            }
                                                        }}
                                                    >
                                                        <option value="DRAFT">Draft</option>
                                                        <option value="PUBLISHED">Published</option>
                                                        <option value="CLOSED">Closed</option>
                                                    </select>
                                                </div>
                                            ) : (
                                                `Completed ${item.attemptedAt ? new Date(item.attemptedAt).toLocaleDateString() : "—"}`
                                            )}
                                        </div>
                                    </div>
                                    <div className={`font-mono text-sm font-medium tabular shrink-0 ${!isTeacher ? getScoreTextClass(item.score) : "text-[color:var(--text-secondary)] font-sans"}`}>
                                        {isTeacher ? "View students" : `${item.score}%`}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {!isTeacher && attemptTotalPages > 1 && (
                        <div className="flex justify-center items-center gap-3 pt-4 border-t border-[color:var(--border-light)] mt-4">
                            <button
                                className="inline-flex items-center gap-1 h-9 px-3 bg-[color:var(--bg-card)] border border-[color:var(--border)] text-[color:var(--text-secondary)] rounded-lg font-sans text-sm cursor-pointer transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed"
                                onClick={() => setAttemptPage((p) => Math.max(0, p - 1))}
                                disabled={attemptPage === 0}
                            >
                                <FiChevronLeft size={15} /> Prev
                            </button>
                            <span className="font-mono text-xs tabular text-[color:var(--text-muted)]">
                                {attemptPage + 1} / {attemptTotalPages}
                            </span>
                            <button
                                className="inline-flex items-center gap-1 h-9 px-3 bg-[color:var(--bg-card)] border border-[color:var(--border)] text-[color:var(--text-secondary)] rounded-lg font-sans text-sm cursor-pointer transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed"
                                onClick={() => setAttemptPage((p) => Math.min(attemptTotalPages - 1, p + 1))}
                                disabled={attemptPage >= attemptTotalPages - 1}
                            >
                                Next <FiChevronRight size={15} />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Profile;
