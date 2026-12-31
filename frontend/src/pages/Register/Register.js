import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { authAPI } from "../../api";
import { toast } from "react-toastify";
import { useAuth } from "../../context/UserContext";
import PasswordInput from "../../components/PasswordInput";
import BrandMark from "../../components/BrandMark";
import { inputStyles, primaryButtonStyles } from "../../utils/styles";

const Register = () => {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [formData, setFormData] = useState({ fullName: "", username: "", email: "", phone: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!formData.fullName || !formData.username || !formData.email || !formData.password) {
      toast.error("Please fill all required fields");
      return;
    }
    if (formData.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setLoading(true);
    try {
      const response = await authAPI.register({
        name: formData.fullName,
        username: formData.username,
        email: formData.email,
        phone: formData.phone || null,
        password: formData.password,
      });
      if (response.data?.token) {
        setUser({ token: response.data.token, user: response.data.user });
        toast.success("Account created");
        navigate("/home");
      } else {
        toast.success("Account created. Sign in to continue.");
        navigate("/login");
      }
    } catch (error) {
      if (error.response?.data?.errors) Object.values(error.response.data.errors).forEach((err) => toast.error(err));
      else toast.error(error.response?.data?.message || "Registration failed");
      if (!error.response) toast.error("Network error. Check your connection.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[color:var(--bg-primary)] p-6">
      <div className="w-full max-w-[420px] bg-[color:var(--bg-card)] border border-[color:var(--border)] rounded-2xl p-8 sm:p-10 shadow-soft animate-slide-up">
        <div className="mb-8">
          <Link to="/" className="no-underline inline-flex">
            <BrandMark />
          </Link>
        </div>

        <h1 className="text-[22px] font-medium tracking-[-0.015em] text-[color:var(--text-primary)] mb-1">
          Create account
        </h1>
        <p className="text-[color:var(--text-secondary)] text-sm mb-6">
          Register as a student to take quizzes.
        </p>

        <form className="flex flex-col gap-4" onSubmit={handleRegister}>
          {[
            { label: "Full name", name: "fullName", type: "text", placeholder: "Full name", required: true },
            { label: "Username", name: "username", type: "text", placeholder: "Username", required: true },
            { label: "Email", name: "email", type: "email", placeholder: "you@example.com", required: true },
            { label: "Phone (optional)", name: "phone", type: "tel", placeholder: "Phone number", required: false },
          ].map((field) => (
            <div key={field.name} className="flex flex-col gap-1.5">
              <label className="text-[13px] font-medium text-[color:var(--text-primary)]">
                {field.label}
                {field.required && <span className="text-[color:var(--accent)] ml-0.5">*</span>}
              </label>
              <input
                type={field.type}
                name={field.name}
                className={inputStyles}
                placeholder={field.placeholder}
                value={formData[field.name]}
                onChange={handleChange}
              />
            </div>
          ))}

          <div className="flex flex-col gap-1.5">
            <label className="text-[13px] font-medium text-[color:var(--text-primary)]">
              Password<span className="text-[color:var(--accent)] ml-0.5">*</span>
            </label>
            <PasswordInput
              name="password"
              className={inputStyles}
              placeholder="At least 8 characters"
              value={formData.password}
              onChange={handleChange}
            />
          </div>

          <p className="text-xs text-[color:var(--text-muted)] leading-relaxed">
            New accounts start as Student. Need a teacher account? Ask your administrator.
          </p>

          <button type="submit" className={primaryButtonStyles} disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <div className="text-center mt-6 text-[13px] text-[color:var(--text-secondary)]">
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-[color:var(--accent)] hover:text-[color:var(--accent-hover)]">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Register;
