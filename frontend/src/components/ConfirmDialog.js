import React from "react";
import { FiAlertTriangle } from "react-icons/fi";

const ConfirmDialog = ({ open, title, message, confirmText = "Confirm", cancelText = "Cancel", variant = "danger", onConfirm, onCancel }) => {
  if (!open) return null;

  const confirmBtnClass = variant === "danger"
    ? "h-10 px-4 bg-[color:var(--danger)] text-white border-none rounded-lg text-sm font-medium cursor-pointer transition-opacity duration-150 hover:opacity-90"
    : "h-10 px-4 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-none rounded-lg text-sm font-medium cursor-pointer transition-colors duration-150 hover:bg-[color:var(--btn-primary-bg-hover)]";

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" onClick={onCancel}>
      <div className="absolute inset-0 bg-black/50" />

      <div
        className="relative bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-6 w-full max-w-sm shadow-float animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 mb-5">
          <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${variant === "danger" ? "bg-[color:var(--danger-light)] text-[color:var(--danger)]" : "bg-[color:var(--accent-light)] text-[color:var(--accent)]"}`}>
            <FiAlertTriangle size={16} strokeWidth={1.6} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-medium text-[color:var(--text-primary)] mb-1">{title}</h3>
            <p className="text-sm text-[color:var(--text-secondary)] leading-relaxed">{message}</p>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            className="h-10 px-4 bg-transparent text-[color:var(--text-primary)] border border-[color:var(--border)] rounded-lg text-sm font-medium cursor-pointer transition-colors duration-150 hover:bg-[color:var(--bg-hover)]"
            onClick={onCancel}
          >
            {cancelText}
          </button>
          <button className={confirmBtnClass} onClick={onConfirm}>
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
