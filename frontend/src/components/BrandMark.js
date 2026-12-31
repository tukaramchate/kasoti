import React from "react";

/**
 * Flat geometric brand mark derived from Kasoti's K-checkmark motif.
 * Adapts cleanly to both light (warm paper) and dark (graphite) surfaces.
 */
const BrandMark = ({ size = "md", showWordmark = true, className = "" }) => {
  const iconSize = size === "lg" ? 28 : size === "sm" ? 20 : 24;
  const textClass =
    size === "lg"
      ? "text-[22px] font-semibold tracking-[-0.02em]"
      : size === "sm"
      ? "text-[15px] font-semibold tracking-[-0.01em]"
      : "text-[17px] font-semibold tracking-[-0.015em]";

  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="26"
          height="26"
          rx="6"
          fill="var(--accent)"
        />
        <path
          d="M8.5 14.75L12.25 18.5L19.75 9.75"
          stroke="var(--accent-ink)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span className={`font-sans text-[color:var(--text-primary)] leading-none ${textClass}`}>
          Kasoti
        </span>
      )}
    </span>
  );
};

export default BrandMark;

