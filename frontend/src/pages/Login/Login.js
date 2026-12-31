import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authAPI } from "../../api";
import { toast } from "react-toastify";
import { useAuth } from "../../context/UserContext";
import PasswordInput from "../../components/PasswordInput";
import BrandMark from "../../components/BrandMark";
import { inputStyles, primaryButtonStyles, ghostButtonStyles } from "../../utils/styles";

const Login = () => {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirect");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);

  const [showReset, setShowReset] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) { toast.error("Please enter username and password"); return; }
    setLoading(true);
    try {
      const response = await authAPI.login(username, password);
      setUser({ token: response.data.token, user: response.data.user });
      toast.success("Signed in");
      navigate(redirectTo || "/home");
    } catch (error) {
      if (error.response?.status === 401) toast.error("Invalid username or password");
      else if (error.response?.data?.errors) Object.values(error.response.data.errors).forEach((err) => toast.error(err));
      else toast.error(error.response?.data?.message || "Login failed");
      if (!error.response) toast.error("Network error. Check your connection.");
    } finally { setLoading(false); }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    if (!forgotEmail || !forgotEmail.includes("@")) { toast.error("Please enter a valid email"); return; }
    setForgotLoading(true);
    try {
      await authAPI.forgotPassword(forgotEmail);
      toast.success("Reset link sent. Check your email.");
      setShowForgot(false); setShowReset(true);
    } catch (error) { toast.error(error.response?.data?.message || "Failed to send reset email"); }
    finally { setForgotLoading(false); }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetToken.trim()) { toast.error("Please enter the reset token"); return; }
    if (newPassword.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    setResetLoading(true);
    try {
      await authAPI.resetPassword(resetToken.trim(), newPassword);
      toast.success("Password reset. You can now sign in.");
      setShowReset(false); setResetToken(""); setNewPassword("");
    } catch (error) { toast.error(error.response?.data?.message || "Failed to reset password"); }
    finally { setResetLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[color:var(--bg-primary)] p-6">
      <div className="w-full max-w-[400px] bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-2xl p-8 sm:p-10 shadow-soft animate-slide-up">
        <div className="mb-8">
          <Link to="/" className="no-underline inline-flex">
            <BrandMark />
          </Link>
        </div>

        {showForgot && (
          <>
            <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[color:var(--text-primary)] mb-1">
              Reset your password
            </h1>
            <p className="text-[color:var(--text-secondary)] text-sm mb-6">
              Enter your email to receive a reset token.
            </p>
            <form className="flex flex-col gap-4" onSubmit={handleForgotPassword}>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-[color:var(--text-primary)]">Email</label>
                <input
                  type="email"
                  className={inputStyles}
                  placeholder="you@example.com"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                />
              </div>
              <button type="submit" className={primaryButtonStyles} disabled={forgotLoading}>
                {forgotLoading ? "Sending..." : "Send reset link"}
              </button>
            </form>
            <div className="text-center mt-6 text-sm">
              <button className={ghostButtonStyles} onClick={() => setShowForgot(false)}>
                Back to sign in
              </button>
            </div>
          </>
        )}

        {showReset && (
          <>
            <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[color:var(--text-primary)] mb-1">
              Set a new password
            </h1>
            <p className="text-[color:var(--text-secondary)] text-sm mb-6">
              Paste the token from your email and choose a new password.
            </p>
            <form className="flex flex-col gap-4" onSubmit={handleResetPassword}>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-[color:var(--text-primary)]">Reset token</label>
                <input
                  type="text"
                  className={`${inputStyles} font-mono`}
                  placeholder="Token from email"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-[color:var(--text-primary)]">New password</label>
                <PasswordInput
                  className={inputStyles}
                  placeholder="At least 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <button type="submit" className={primaryButtonStyles} disabled={resetLoading}>
                {resetLoading ? "Resetting..." : "Reset password"}
              </button>
            </form>
            <div className="text-center mt-6 text-sm">
              <button className={ghostButtonStyles} onClick={() => { setShowReset(false); setShowForgot(false); }}>
                Back to sign in
              </button>
            </div>
          </>
        )}

        {!showForgot && !showReset && (
          <>
            <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[color:var(--text-primary)] mb-1">
              Sign in
            </h1>
            <p className="text-[color:var(--text-secondary)] text-sm mb-6">
              Use your Kasoti username and password.
            </p>

            <form className="flex flex-col gap-4" onSubmit={handleLogin}>
              <div className="flex flex-col gap-1.5">
                <label className="text-[13px] font-medium text-[color:var(--text-primary)]">Username</label>
                <input
                  type="text"
                  className={inputStyles}
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[13px] font-medium text-[color:var(--text-primary)]">Password</label>
                  <button type="button" className={ghostButtonStyles} onClick={() => setShowForgot(true)}>
                    Forgot password?
                  </button>
                </div>
                <PasswordInput
                  className={inputStyles}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button type="submit" className={`${primaryButtonStyles} mt-2`} disabled={loading}>
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <div className="text-center mt-6 text-[13px] text-[color:var(--text-secondary)]">
              No account yet?{" "}
              <Link to="/register" className="font-medium text-[color:var(--accent)] hover:text-[color:var(--accent-hover)]">
                Create one
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Login;
