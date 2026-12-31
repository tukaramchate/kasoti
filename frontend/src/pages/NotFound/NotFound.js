import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/UserContext";
import { FiArrowLeft, FiHome } from "react-icons/fi";
import BrandMark from "../../components/BrandMark";

const NotFound = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[color:var(--bg-primary)] p-6">
      <div className="max-w-sm w-full text-center">
        <div className="flex justify-center mb-10">
          <BrandMark />
        </div>
        <div className="font-mono text-[64px] font-medium leading-none text-[color:var(--text-primary)] tabular tracking-[-0.04em] mb-4">
          404
        </div>
        <h1 className="text-xl font-medium text-[color:var(--text-primary)] mb-2">
          Page not found
        </h1>
        <p className="text-[color:var(--text-secondary)] mb-8 text-sm leading-relaxed">
          The page you requested does not exist or has been moved.
        </p>
        <Link
          to={user ? "/home" : "/"}
          className="inline-flex items-center justify-center gap-2 h-10 px-5 bg-[color:var(--btn-primary-bg)] text-[color:var(--btn-primary-text)] rounded-lg font-medium text-sm no-underline transition-colors duration-150 hover:bg-[color:var(--btn-primary-bg-hover)]"
        >
          {user ? <FiHome size={15} strokeWidth={1.6} /> : <FiArrowLeft size={15} strokeWidth={1.6} />}
          {user ? "Back to quizzes" : "Back to home"}
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
