import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { quizAPI } from "../../api";
import { useAuth } from "../../context/UserContext";
import { FiClock, FiUser, FiBookOpen, FiArrowRight, FiAlertCircle } from "react-icons/fi";
import LoadingSpinner from "../../components/LoadingSpinner";
import BrandMark from "../../components/BrandMark";

const ShareQuiz = () => {
    const { shareCode } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [quiz, setQuiz] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchQuiz = useCallback(async () => {
        try {
            const response = await quizAPI.getByShareCode(shareCode);
            setQuiz(response.data);
        } catch (err) {
            setError(err.response?.data?.message || "Quiz not found or no longer available.");
        } finally {
            setLoading(false);
        }
    }, [shareCode]);

    useEffect(() => {
        fetchQuiz();
    }, [fetchQuiz]);

    const handleStartQuiz = () => {
        if (user && quiz) navigate(`/quiz/${quiz.id}`);
        else navigate(`/login?redirect=/quiz/${quiz?.id}`);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[color:var(--bg-primary)] p-6">
                <LoadingSpinner />
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[color:var(--bg-primary)] p-6">
                <div className="w-full max-w-sm bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-2xl p-8 text-center shadow-soft">
                    <div className="w-10 h-10 rounded-lg bg-[color:var(--bg-hover)] text-[color:var(--text-muted)] flex items-center justify-center mx-auto mb-4">
                        <FiAlertCircle size={18} strokeWidth={1.6} />
                    </div>
                    <h1 className="text-lg font-medium text-[color:var(--text-primary)] mb-2">Quiz not found</h1>
                    <p className="text-[color:var(--text-secondary)] mb-6 text-sm">{error}</p>
                    <button
                        className="w-full h-10 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-none rounded-lg font-medium text-sm cursor-pointer transition-colors duration-150 hover:bg-[color:var(--btn-primary-bg-hover)]"
                        onClick={() => navigate(user ? "/home" : "/")}
                    >
                        {user ? "Back to quizzes" : "Go to home"}
                    </button>
                </div>
            </div>
        );
    }

    const questionCount = quiz?.questionCount || quiz?.questions?.length || 0;

    return (
        <div className="min-h-screen flex items-center justify-center bg-[color:var(--bg-primary)] p-6">
            <div className="w-full max-w-[440px] bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-2xl p-8 shadow-soft animate-slide-up">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-[color:var(--border-light)]">
                    <BrandMark size="sm" />
                    <span className="font-mono text-xs text-[color:var(--text-muted)] tabular">{shareCode}</span>
                </div>

                <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[color:var(--text-primary)] mb-2 leading-snug">
                    {quiz?.title}
                </h1>

                {quiz?.description && (
                    <p className="text-[color:var(--text-secondary)] mb-5 text-sm leading-relaxed">
                        {quiz.description}
                    </p>
                )}

                <div className="flex flex-wrap gap-x-5 gap-y-2 mb-6 text-[13px] text-[color:var(--text-secondary)] font-mono tabular">
                    <span className="inline-flex items-center gap-1.5">
                        <FiBookOpen size={14} strokeWidth={1.6} className="text-[color:var(--text-muted)]" />
                        {questionCount} {questionCount === 1 ? "question" : "questions"}
                    </span>
                    {quiz?.timeLimitMinutes && (
                        <span className="inline-flex items-center gap-1.5">
                            <FiClock size={14} strokeWidth={1.6} className="text-[color:var(--text-muted)]" />
                            {quiz.timeLimitMinutes} min
                        </span>
                    )}
                    {quiz?.category && (
                        <span className="font-sans text-[color:var(--text-secondary)]">{quiz.category}</span>
                    )}
                </div>

                {quiz?.creatorUsername && (
                    <div className="flex items-center gap-1.5 mb-6 text-xs text-[color:var(--text-muted)]">
                        <FiUser size={13} strokeWidth={1.6} />
                        Created by <span className="font-medium text-[color:var(--text-secondary)]">{quiz.creatorUsername}</span>
                    </div>
                )}

                <button
                    className="w-full h-11 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-none rounded-lg font-medium text-sm cursor-pointer transition-colors duration-150 hover:bg-[color:var(--btn-primary-bg-hover)] inline-flex items-center justify-center gap-2"
                    onClick={handleStartQuiz}
                >
                    {user ? "Start quiz" : "Sign in to start"}
                    <FiArrowRight size={15} strokeWidth={1.6} />
                </button>

                {!user && (
                    <div className="text-center mt-5 text-[13px] text-[color:var(--text-secondary)]">
                        No account yet?{" "}
                        <Link to="/register" className="text-[color:var(--accent)] font-medium hover:underline">
                            Create one
                        </Link>
                    </div>
                )}
            </div>
        </div>
    );
};

export default ShareQuiz;
