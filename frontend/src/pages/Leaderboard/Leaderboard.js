import React, { useEffect, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import { quizAPI } from "../../api";
import { useAuth } from "../../context/UserContext";
import LoadingSpinner from "../../components/LoadingSpinner";
import PageHeader from "../../components/PageHeader";
import { FiAward, FiClock } from "react-icons/fi";
import { formatTime } from "../../utils/styles";

const RankCell = ({ rank }) => {
    if (rank === 1) {
        return (
            <span className="w-6 h-6 rounded-sm bg-[color:var(--accent)] text-[color:var(--accent-ink)] font-mono text-xs font-medium inline-flex items-center justify-center tabular">
                {rank}
            </span>
        );
    }
    if (rank <= 3) {
        return (
            <span className="w-6 h-6 rounded-sm bg-[color:var(--bg-hover)] border border-[color:var(--border)] text-[color:var(--text-primary)] font-mono text-xs font-medium inline-flex items-center justify-center tabular">
                {rank}
            </span>
        );
    }
    return <span className="font-mono text-xs text-[color:var(--text-muted)] tabular pl-1.5">{rank}</span>;
};

const formatDate = (dateString) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString();
};

const Leaderboard = () => {
    const { id } = useParams();
    const [leaderboard, setLeaderboard] = useState([]);
    const [quizTitle, setQuizTitle] = useState("");
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    const fetchData = useCallback(async () => {
        try {
            const [leaderboardRes, quizRes] = await Promise.all([
                quizAPI.getLeaderboard(id),
                quizAPI.getQuizById(id),
            ]);
            setQuizTitle(quizRes.data.title);
            const sorted = (leaderboardRes.data || []).sort((a, b) => {
                if (b.score !== a.score) return b.score - a.score;
                return (a.timeTakenSeconds || 0) - (b.timeTakenSeconds || 0);
            });
            setLeaderboard(sorted);
        } catch (error) {
            console.error("Error fetching leaderboard:", error);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    if (loading) {
        return (
            <div className="min-h-screen bg-[color:var(--bg-primary)] p-6">
                <LoadingSpinner />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[color:var(--bg-primary)] px-4 sm:px-6 py-8">
            <div className="max-w-[820px] mx-auto">
                <PageHeader title="Leaderboard" subtitle={quizTitle} />

                <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl overflow-hidden">
                    {leaderboard.length === 0 ? (
                        <div className="py-16 px-6 text-center">
                            <FiAward size={22} strokeWidth={1.6} className="mx-auto text-[color:var(--text-muted)] mb-3" />
                            <h3 className="text-sm font-medium text-[color:var(--text-primary)] mb-1">No scores yet</h3>
                            <p className="text-[color:var(--text-secondary)] text-[13px]">
                                Be the first to submit this quiz and appear on the board.
                            </p>
                        </div>
                    ) : (
                        <div>
                            <div className="grid grid-cols-[52px_1fr_80px_88px_100px] max-sm:grid-cols-[44px_1fr_72px_72px] gap-2 px-5 py-3 bg-[color:var(--bg-secondary)]/60 border-b border-[color:var(--border)] text-xs font-medium text-[color:var(--text-muted)]">
                                <div>Rank</div>
                                <div>Student</div>
                                <div className="text-right">Score</div>
                                <div className="text-right">Time</div>
                                <div className="text-right max-sm:hidden">Date</div>
                            </div>

                            {leaderboard.map((attempt, index) => {
                                const username = attempt.username || attempt.user?.username;
                                const isCurrentUser = user?.user?.username === username;
                                const rank = index + 1;

                                return (
                                    <div
                                        key={attempt.id || index}
                                        className={`grid grid-cols-[52px_1fr_80px_88px_100px] max-sm:grid-cols-[44px_1fr_72px_72px] gap-2 items-center px-5 py-3.5 border-b border-[color:var(--border-light)] last:border-b-0 ${
                                            isCurrentUser
                                                ? "bg-[color:var(--accent-light)]"
                                                : "hover:bg-[color:var(--bg-hover)]/50 transition-colors duration-150"
                                        }`}
                                    >
                                        <div className="flex items-center">
                                            <RankCell rank={rank} />
                                        </div>

                                        <div className="flex items-center gap-2.5 min-w-0">
                                            <div className="w-7 h-7 rounded-full bg-[color:var(--bg-hover)] border border-[color:var(--border)] flex items-center justify-center font-medium text-xs shrink-0 text-[color:var(--text-primary)]">
                                                {username ? username.charAt(0).toUpperCase() : "?"}
                                            </div>
                                            <div className="min-w-0 flex items-center gap-2">
                                                <span className="text-sm font-medium text-[color:var(--text-primary)] truncate">
                                                    {username || "Unknown"}
                                                </span>
                                                {isCurrentUser && (
                                                    <span className="text-[11px] font-mono text-[color:var(--accent)]">You</span>
                                                )}
                                            </div>
                                        </div>

                                        <div className={`text-right font-mono text-sm font-medium tabular ${rank === 1 ? "text-[color:var(--accent)]" : "text-[color:var(--text-primary)]"}`}>
                                            {attempt.score}%
                                        </div>

                                        <div className="flex items-center justify-end gap-1 font-mono text-xs tabular text-[color:var(--text-secondary)]">
                                            <FiClock size={12} strokeWidth={1.6} className="text-[color:var(--text-muted)] shrink-0" />
                                            {formatTime(attempt.timeTakenSeconds || attempt.timeTaken)}
                                        </div>

                                        <div className="text-right font-mono text-xs tabular text-[color:var(--text-muted)] max-sm:hidden">
                                            {formatDate(attempt.attemptedAt || attempt.completedAt)}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Leaderboard;
