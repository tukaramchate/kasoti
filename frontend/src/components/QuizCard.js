import React, { useState } from 'react';
import { FiClock, FiEdit, FiAward, FiTrash2, FiUsers, FiSend, FiLock, FiShare2 } from 'react-icons/fi';
import { useAuth } from '../context/UserContext';
import { useNavigate } from 'react-router-dom';
import { quizAPI } from '../api';
import { toast } from 'react-toastify';
import ConfirmDialog from './ConfirmDialog';

const QuizCard = ({ quiz, onClick, onDelete, onPublish, onClose }) => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const currentUser = user?.user;
    const isOwner = currentUser?.username === (quiz.creatorUsername || quiz.username);
    const [confirmDialog, setConfirmDialog] = useState({ open: false, title: '', message: '', onConfirm: null });

    const handleEdit = (e) => {
        e.stopPropagation();
        navigate(`/editQuiz/${quiz.id}`);
    };

    const handleDelete = (e) => {
        e.stopPropagation();
        setConfirmDialog({
            open: true,
            title: 'Delete quiz',
            message: `Are you sure you want to delete "${quiz.title}"?`,
            onConfirm: () => onDelete && onDelete(quiz.id),
        });
    };

    const handlePublish = async (e) => {
        e.stopPropagation();
        try {
            const response = await quizAPI.publishQuiz(quiz.id);
            const shareCode = response.data?.shareCode;
            if (shareCode) {
                const shareUrl = `${window.location.origin}/share/${shareCode}`;
                toast.success(
                    <div>
                        <div>Quiz published</div>
                        <div className="text-xs mt-1 font-mono opacity-80">
                            Code: {shareCode}
                        </div>
                    </div>,
                    { autoClose: 8000 }
                );
                navigator.clipboard?.writeText(shareUrl);
            } else {
                toast.success('Quiz published');
            }
            if (onPublish) onPublish(quiz.id);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to publish quiz');
        }
    };

    const handleClose = async (e) => {
        e.stopPropagation();
        setConfirmDialog({
            open: true,
            title: 'Close quiz',
            message: `Close "${quiz.title}"? Students will no longer be able to attempt it.`,
            onConfirm: async () => {
                try {
                    await quizAPI.closeQuiz(quiz.id);
                    toast.success('Quiz closed');
                    if (onClose) onClose(quiz.id);
                } catch (error) {
                    toast.error(error.response?.data?.message || 'Failed to close quiz');
                }
            },
        });
    };

    const handleCopyShareCode = (e) => {
        e.stopPropagation();
        const shareUrl = `${window.location.origin}/share/${quiz.shareCode}`;
        navigator.clipboard?.writeText(shareUrl).then(() => {
            toast.success('Share link copied');
        });
    };

    const handleViewStudents = (e) => {
        e.stopPropagation();
        navigate(`/quiz/${quiz.id}/students`);
    };

    const handleLeaderboard = (e) => {
        e.stopPropagation();
        navigate(`/leaderboard/${quiz.id}`);
    };

    const statusLabel = {
        PUBLISHED: 'Published',
        CLOSED: 'Closed',
        DRAFT: 'Draft',
    };

    const statusDotColor = {
        PUBLISHED: 'bg-[color:var(--success)]',
        CLOSED: 'bg-[color:var(--danger)]',
        DRAFT: 'bg-[color:var(--text-muted)]',
    };

    const difficultyLabel = {
        EASY: 'Easy',
        MEDIUM: 'Medium',
        HARD: 'Hard',
    };

    const difficultyText = {
        EASY: 'text-[color:var(--success)]',
        MEDIUM: 'text-[color:var(--warning)]',
        HARD: 'text-[color:var(--danger)]',
    };

    const questionCount = quiz.questionCount || quiz.questions?.length || 0;
    const creatorName = quiz.creatorUsername || quiz.username;
    const tagList = quiz.tags ? quiz.tags.split(',').map(t => t.trim()).filter(Boolean) : [];
    const iconBtnClass = "w-7 h-7 bg-transparent border-none rounded-md cursor-pointer flex items-center justify-center transition-colors duration-150 text-[color:var(--text-muted)] hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]";

    return (
        <>
            <div
                className="bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-5 cursor-pointer transition-colors duration-150 hover:border-[color:var(--text-muted)] flex flex-col h-full"
                onClick={onClick}
            >
                {/* Meta header row */}
                <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-medium text-[color:var(--text-secondary)] truncate">
                        {quiz.category || 'General'}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                        {quiz.status && quiz.status !== 'PUBLISHED' && (
                            <span className="inline-flex items-center gap-1.5 text-xs text-[color:var(--text-secondary)]">
                                <span className={`w-1.5 h-1.5 rounded-full ${statusDotColor[quiz.status] || statusDotColor.DRAFT}`} />
                                {statusLabel[quiz.status] || quiz.status}
                            </span>
                        )}
                        {quiz.difficulty && (
                            <span className={`text-xs font-medium ${difficultyText[quiz.difficulty] || 'text-[color:var(--text-secondary)]'}`}>
                                {difficultyLabel[quiz.difficulty] || quiz.difficulty}
                            </span>
                        )}
                    </div>
                </div>

                {/* Title */}
                <h3 className="text-[16px] font-medium text-[color:var(--text-primary)] m-0 mb-3 leading-snug line-clamp-2">
                    {quiz.title}
                </h3>

                {/* Meta row */}
                <div className="flex items-center gap-4 text-[color:var(--text-muted)] text-xs font-mono tabular mb-3">
                    <span>{questionCount} {questionCount === 1 ? 'question' : 'questions'}</span>
                    <span className="flex items-center gap-1">
                        <FiClock size={12} strokeWidth={1.6} />
                        {quiz.timeLimitMinutes || questionCount} min
                    </span>
                </div>

                {/* Tags */}
                {tagList.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                        {tagList.slice(0, 3).map((tag) => (
                            <span
                                key={tag}
                                className="inline-flex items-center bg-[color:var(--bg-hover)] text-[color:var(--text-secondary)] px-2 py-0.5 rounded-sm text-[11px] font-mono"
                            >
                                {tag}
                            </span>
                        ))}
                        {tagList.length > 3 && (
                            <span className="text-[color:var(--text-muted)] text-[11px] font-mono py-0.5 px-1">
                                +{tagList.length - 3}
                            </span>
                        )}
                    </div>
                )}

                {/* Spacer */}
                <div className="flex-1" />

                {/* Footer */}
                <div className="flex justify-between items-center pt-3 mt-1 border-t border-[color:var(--border-light)]">
                    <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 bg-[color:var(--bg-hover)] border border-[color:var(--border)] rounded-full flex items-center justify-center text-[color:var(--text-primary)] text-[11px] font-medium shrink-0">
                            {creatorName?.charAt(0).toUpperCase() || '?'}
                        </div>
                        <span className="text-[color:var(--text-secondary)] text-xs truncate">
                            {creatorName || 'Unknown'}
                        </span>
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                        <button
                            className={iconBtnClass}
                            onClick={handleLeaderboard}
                            title="Leaderboard"
                            aria-label="View leaderboard"
                        >
                            <FiAward size={14} strokeWidth={1.6} />
                        </button>
                        {isOwner && (
                            <>
                                {quiz.status === 'DRAFT' && (
                                    <button
                                        className={`${iconBtnClass} hover:text-[color:var(--accent)]`}
                                        onClick={handlePublish}
                                        title="Publish quiz"
                                        aria-label="Publish quiz"
                                    >
                                        <FiSend size={14} strokeWidth={1.6} />
                                    </button>
                                )}
                                {quiz.status === 'PUBLISHED' && (
                                    <>
                                        {quiz.shareCode && (
                                            <button
                                                className={iconBtnClass}
                                                onClick={handleCopyShareCode}
                                                title="Copy share link"
                                                aria-label="Copy share link"
                                            >
                                                <FiShare2 size={14} strokeWidth={1.6} />
                                            </button>
                                        )}
                                        <button
                                            className={iconBtnClass}
                                            onClick={handleViewStudents}
                                            title="View students"
                                            aria-label="View students"
                                        >
                                            <FiUsers size={14} strokeWidth={1.6} />
                                        </button>
                                        <button
                                            className={`${iconBtnClass} hover:text-[color:var(--danger)] hover:bg-[color:var(--danger-light)]`}
                                            onClick={handleClose}
                                            title="Close quiz"
                                            aria-label="Close quiz"
                                        >
                                            <FiLock size={14} strokeWidth={1.6} />
                                        </button>
                                    </>
                                )}
                                <button
                                    className={iconBtnClass}
                                    onClick={handleEdit}
                                    title="Edit quiz"
                                    aria-label="Edit quiz"
                                >
                                    <FiEdit size={14} strokeWidth={1.6} />
                                </button>
                                <button
                                    className={`${iconBtnClass} hover:text-[color:var(--danger)] hover:bg-[color:var(--danger-light)]`}
                                    onClick={handleDelete}
                                    title="Delete quiz"
                                    aria-label="Delete quiz"
                                >
                                    <FiTrash2 size={14} strokeWidth={1.6} />
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </div>

            <ConfirmDialog
                open={confirmDialog.open}
                title={confirmDialog.title}
                message={confirmDialog.message}
                variant="danger"
                onConfirm={() => { confirmDialog.onConfirm?.(); setConfirmDialog(d => ({ ...d, open: false })); }}
                onCancel={() => setConfirmDialog(d => ({ ...d, open: false }))}
            />
        </>
    );
};

export default QuizCard;
