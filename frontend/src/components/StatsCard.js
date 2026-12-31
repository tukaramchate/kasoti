import React from 'react';

const StatsCard = ({ value, label, note }) => {
    return (
        <div className="bg-[color:var(--bg-card)] border border-[color:var(--border)] px-5 py-4 rounded-xl min-w-[160px] flex-1">
            <div className="text-[13px] font-normal text-[color:var(--text-secondary)] mb-2">{label}</div>
            <div className="text-[28px] font-medium text-[color:var(--text-primary)] leading-none tabular tracking-[-0.02em]">
                {value}
            </div>
            {note && (
                <div className="text-xs text-[color:var(--text-muted)] mt-2">{note}</div>
            )}
        </div>
    );
};

export default StatsCard;
