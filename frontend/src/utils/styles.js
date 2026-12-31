// ─── Shared style constants ───────────────────────────────────────────────────
export const inputStyles =
    "w-full py-2.5 px-3 font-sans text-sm text-[color:var(--text-primary)] bg-[color:var(--bg-input)] border border-[color:var(--border)] rounded-lg outline-none transition-colors duration-150 focus:border-[color:var(--accent)] placeholder:text-[color:var(--text-muted)]";

export const primaryButtonStyles =
    "w-full h-11 px-4 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-none rounded-lg font-sans text-sm font-medium cursor-pointer transition-[background-color,opacity,transform] duration-150 hover:bg-[color:var(--btn-primary-bg-hover)] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100";

export const accentButtonStyles =
    "inline-flex items-center justify-center gap-2 h-10 px-4 bg-[color:var(--accent)] text-[color:var(--accent-ink)] border-none rounded-lg font-sans text-sm font-medium cursor-pointer transition-[background-color,opacity,transform] duration-150 hover:bg-[color:var(--accent-hover)] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed";

export const secondaryButtonStyles =
    "inline-flex items-center justify-center gap-2 h-10 px-4 bg-[color:var(--bg-card)] text-[color:var(--text-primary)] border border-[color:var(--border)] rounded-lg font-sans text-sm font-medium cursor-pointer transition-colors duration-150 hover:bg-[color:var(--bg-hover)] disabled:opacity-50 disabled:cursor-not-allowed";

export const ghostButtonStyles =
    "bg-transparent border-none text-[color:var(--accent)] font-sans text-[13px] font-medium cursor-pointer p-0 transition-colors duration-150 hover:text-[color:var(--accent-hover)] hover:underline";

// ─── Shared helper functions ──────────────────────────────────────────────────
/**
 * Format seconds into "Xm Ys" string.
 * @param {number|null} seconds
 */
export const formatTime = (seconds) => {
    if (!seconds && seconds !== 0) return "-";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins === 0) return `${secs}s`;
    return `${mins}m ${secs}s`;
};

/**
 * Returns Tailwind class string for coloured score badges.
 * @param {number} score  0-100
 */
export const getScoreClass = (score) => {
    if (score >= 80) return "bg-[color:var(--success-light)] text-[color:var(--success)]";
    if (score >= 50) return "bg-[color:var(--warning-light)] text-[color:var(--warning)]";
    return "bg-[color:var(--danger-light)] text-[color:var(--danger)]";
};

/**
 * Returns Tailwind text-color class for score (no background).
 * @param {number} score  0-100
 */
export const getScoreTextClass = (score) => {
    if (score >= 80) return "text-[color:var(--success)]";
    if (score >= 50) return "text-[color:var(--warning)]";
    return "text-[color:var(--danger)]";
};
