import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';

const PageHeader = ({ title, subtitle }) => {
    const navigate = useNavigate();

    return (
        <div className="flex items-center gap-3 mb-6">
            <button
                className="inline-flex items-center gap-2 h-9 px-3 bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-lg text-sm font-medium text-[color:var(--text-secondary)] cursor-pointer transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]"
                onClick={() => navigate(-1)}
            >
                <FiArrowLeft size={15} strokeWidth={1.6} />
                Back
            </button>
            <div className="min-w-0">
                <h1 className="text-xl font-medium text-[color:var(--text-primary)] m-0 leading-tight">{title}</h1>
                {subtitle && <p className="text-[13px] text-[color:var(--text-secondary)] mt-0.5">{subtitle}</p>}
            </div>
        </div>
    );
};

export default PageHeader;
