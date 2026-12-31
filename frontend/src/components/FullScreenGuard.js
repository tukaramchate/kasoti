import React, { useState, useEffect, useCallback } from "react";
import useFullScreen from "../hooks/useFullScreen";
import { FiMaximize, FiAlertTriangle } from "react-icons/fi";

const MAX_VIOLATIONS = 3;

/**
 * FullScreenGuard wraps quiz content and enforces full-screen mode.
 *
 * Props:
 *  - enabled: boolean — whether full-screen is required for this quiz
 *  - onAutoSubmit: () => void — called when violation limit is reached
 *  - children: React.ReactNode — the quiz UI
 */
const FullScreenGuard = ({ enabled, onAutoSubmit, children }) => {
  const { isFullScreen, enterFullScreen, isSupported } = useFullScreen();
  const [violations, setViolations] = useState(0);
  const [hasEnteredOnce, setHasEnteredOnce] = useState(false);
  const [showUnsupportedWarning, setShowUnsupportedWarning] = useState(false);

  // Track when user exits full screen after having entered
  useEffect(() => {
    if (!enabled || !hasEnteredOnce) return;
    if (!isFullScreen) {
      setViolations((prev) => {
        const next = prev + 1;
        if (next >= MAX_VIOLATIONS && onAutoSubmit) {
          onAutoSubmit();
        }
        return next;
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isFullScreen]);

  // Cleanup: exit full screen when component unmounts (quiz submitted/navigated away)
  useEffect(() => {
    return () => {
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      }
    };
  }, []);

  const handleEnterFullScreen = useCallback(async () => {
    if (!isSupported) {
      setShowUnsupportedWarning(true);
      setHasEnteredOnce(true);
      return;
    }
    await enterFullScreen();
    setHasEnteredOnce(true);
  }, [enterFullScreen, isSupported]);

  const handleReEnterFullScreen = useCallback(async () => {
    await enterFullScreen();
  }, [enterFullScreen]);

  // ─── If not enabled, just render children ───
  if (!enabled) return <>{children}</>;

  // ─── Gate: Must enter full screen first ───
  if (!hasEnteredOnce) {
    return (
      <div className="min-h-screen bg-[color:var(--bg-primary)] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-2xl p-8 text-center shadow-soft">
          <div className="w-12 h-12 mx-auto mb-5 rounded-xl bg-[color:var(--accent-light)] flex items-center justify-center">
            <FiMaximize className="text-[color:var(--accent)]" size={22} strokeWidth={1.6} />
          </div>
          <h2 className="text-xl font-medium text-[color:var(--text-primary)] mb-2">
            Full screen required
          </h2>
          <p className="text-sm text-[color:var(--text-secondary)] mb-2 leading-relaxed">
            This quiz must be taken in full-screen mode.
          </p>
          <p className="text-xs text-[color:var(--text-muted)] mb-6">
            Exiting full screen counts as a violation. After {MAX_VIOLATIONS} violations, your quiz is submitted automatically.
          </p>
          <button
            onClick={handleEnterFullScreen}
            className="w-full h-11 bg-[color:var(--btn-primary-bg)] hover:bg-[color:var(--btn-primary-bg-hover)] text-[color:var(--btn-primary-text)] border-none rounded-lg font-medium text-sm cursor-pointer transition-colors duration-150 flex items-center justify-center gap-2"
          >
            <FiMaximize size={15} strokeWidth={1.6} />
            Enter full screen and start
          </button>
          {showUnsupportedWarning && (
            <p className="mt-4 text-xs text-[color:var(--warning)] flex items-center gap-1 justify-center">
              <FiAlertTriangle /> Full screen not supported on this browser. Proceeding without it.
            </p>
          )}
        </div>
      </div>
    );
  }

  // ─── Warning overlay when user exits full screen ───
  if (!isFullScreen && isSupported && violations < MAX_VIOLATIONS) {
    return (
      <div className="min-h-screen bg-[color:var(--bg-primary)] relative">
        {/* Blurred quiz content behind */}
        <div className="filter blur-md pointer-events-none opacity-40">
          {children}
        </div>

        {/* Overlay */}
        <div className="fixed inset-0 z-[9999] bg-black/60 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-[color:var(--bg-card)] border border-[color:var(--danger)] rounded-2xl p-8 text-center shadow-float">
            <p className="text-sm font-medium text-[color:var(--text-primary)] mb-1">Full screen exited</p>
            <p className="text-xs text-[color:var(--text-secondary)] mb-5 font-mono tabular">
              Violation {violations} of {MAX_VIOLATIONS}
            </p>
            <button
              onClick={handleReEnterFullScreen}
              className="w-full h-11 bg-[color:var(--btn-primary-bg)] hover:bg-[color:var(--btn-primary-bg-hover)] text-[color:var(--btn-primary-text)] border-none rounded-lg font-medium text-sm cursor-pointer transition-colors duration-150 flex items-center justify-center gap-2"
            >
              <FiMaximize size={15} strokeWidth={1.6} />
              Return to full screen
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── Normal: in full screen or unsupported browser (graceful fallback) ───
  return <>{children}</>;
};

export default FullScreenGuard;
