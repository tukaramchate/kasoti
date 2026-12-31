import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/UserContext";
import { useTheme } from "../context/ThemeContext";
import { FiMoon, FiSun, FiLogOut, FiHome, FiGrid, FiShield } from "react-icons/fi";
import BrandMark from "./BrandMark";

const Navbar = () => {
  const { user, logout } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const currentUser = user?.user;
  const isTeacher = currentUser?.role === "TEACHER" || currentUser?.is_teacher;
  const isAdmin = currentUser?.role === "ADMIN";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const navItemClass = (path) => {
    const active = location.pathname === path;
    return `flex items-center gap-2 h-9 px-3 no-underline text-sm font-medium rounded-lg transition-colors duration-150 ${
      active
        ? "bg-[color:var(--bg-hover)] text-[color:var(--text-primary)]"
        : "text-[color:var(--text-secondary)] hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]"
    }`;
  };

  return (
    <nav className="sticky top-0 z-50 bg-[color:var(--bg-card)] border-b border-[color:var(--border)]">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between px-4 sm:px-6 h-16">
        {/* Left: Brand */}
        <Link to="/home" className="no-underline shrink-0 flex items-center">
          <BrandMark />
        </Link>

        {/* Right: Actions */}
        <div className="flex items-center gap-1 sm:gap-2">
          <Link to="/home" className={navItemClass("/home")}>
            <FiHome size={16} strokeWidth={1.6} />
            <span className="hidden sm:inline">Quizzes</span>
          </Link>

          {isTeacher && (
            <Link to="/dashboard" className={navItemClass("/dashboard")}>
              <FiGrid size={16} strokeWidth={1.6} />
              <span className="hidden sm:inline">Dashboard</span>
            </Link>
          )}

          {isAdmin && (
            <Link to="/admin" className={navItemClass("/admin")}>
              <FiShield size={16} strokeWidth={1.6} />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}

          <div className="w-px h-5 bg-[color:var(--border)] mx-1 hidden sm:block" />

          <button
            className="w-9 h-9 bg-transparent border border-[color:var(--border)] rounded-lg cursor-pointer text-[color:var(--text-secondary)] flex items-center justify-center transition-colors duration-150 hover:bg-[color:var(--bg-hover)] hover:text-[color:var(--text-primary)]"
            onClick={toggleTheme}
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-label="Toggle theme"
          >
            {darkMode ? <FiSun size={16} strokeWidth={1.6} /> : <FiMoon size={16} strokeWidth={1.6} />}
          </button>

          {currentUser && (
            <button
              className="flex items-center gap-2 h-9 px-2 rounded-lg cursor-pointer transition-colors duration-150 hover:bg-[color:var(--bg-hover)] bg-transparent border-none"
              onClick={() => navigate("/profile")}
              aria-label="Profile"
            >
              <div className="w-7 h-7 bg-[color:var(--bg-hover)] border border-[color:var(--border)] rounded-full flex items-center justify-center text-[color:var(--text-primary)] font-medium text-xs shrink-0">
                {currentUser.username?.charAt(0).toUpperCase()}
              </div>
              <span className="hidden md:inline text-[color:var(--text-primary)] font-medium text-sm">
                {currentUser.username}
              </span>
            </button>
          )}

          <button
            className="flex items-center gap-2 h-9 px-3 bg-transparent border border-[color:var(--border)] text-[color:var(--text-secondary)] rounded-lg font-medium text-sm cursor-pointer transition-colors duration-150 hover:bg-[color:var(--danger-light)] hover:text-[color:var(--danger)] hover:border-[color:var(--danger)]"
            onClick={handleLogout}
          >
            <FiLogOut size={15} strokeWidth={1.6} />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
