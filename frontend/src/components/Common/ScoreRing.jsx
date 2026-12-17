import React, { useId } from "react";

const ScoreRing = ({ score = 0, size = 64, strokeWidth = 5.5, gradient = true }) => {
  const safeId = useId().replace(/:/g, "");
  const clamped = Math.min(100, Math.max(0, Math.round(Number(score) || 0)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const solidColor =
    clamped >= 70 ? "var(--success)" : clamped >= 40 ? "var(--primary-bright)" : "var(--warning)";
  const gradId = `sr-grad-${safeId}`;

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        flexShrink: 0,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      title={`${clamped}% Skill Match`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {gradient && (
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={clamped >= 40 ? "#3b82f6" : "#f59e0b"} />
              <stop
                offset="100%"
                stopColor={clamped >= 70 ? "#22d3ee" : clamped >= 40 ? "#38bdf8" : "#fbbf24"}
              />
            </linearGradient>
          </defs>
        )}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border-strong)"
          strokeWidth={strokeWidth}
          opacity="0.55"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={gradient ? `url(#${gradId})` : solidColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1)" }}
        />
      </svg>
      <span
        style={{
          position: "absolute",
          fontSize: size >= 84 ? "1.35rem" : size >= 60 ? "0.86rem" : "0.74rem",
          fontWeight: 800,
          color: gradient && clamped >= 40 ? "var(--primary-bright)" : solidColor,
          letterSpacing: "-0.02em",
        }}
      >
        {clamped}%
      </span>
    </div>
  );
};

export default ScoreRing;
