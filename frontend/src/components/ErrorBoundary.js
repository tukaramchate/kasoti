import React from "react";
import { FiAlertTriangle } from "react-icons/fi";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[color:var(--bg-primary)] p-6">
          <div className="w-full max-w-sm bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-xl p-8 text-center">
            <div className="w-10 h-10 rounded-lg bg-[color:var(--danger-light)] text-[color:var(--danger)] flex items-center justify-center mx-auto mb-4">
              <FiAlertTriangle size={18} strokeWidth={1.6} />
            </div>
            <h1 className="text-lg font-medium text-[color:var(--text-primary)] mb-2">Something went wrong</h1>
            <p className="text-[color:var(--text-secondary)] mb-6 text-sm">
              An unexpected error occurred. Refresh the page to try again.
            </p>
            <button
              className="w-full h-10 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] border-none rounded-lg font-medium text-sm cursor-pointer transition-colors duration-150 hover:bg-[color:var(--btn-primary-bg-hover)]"
              onClick={() => window.location.reload()}
            >
              Refresh page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
