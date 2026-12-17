import React from "react";

const BrandLogo = ({ size = 34 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="ccLogoGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#3b82f6" />
        <stop offset="100%" stopColor="#22d3ee" />
      </linearGradient>
    </defs>
    <path
      d="M12 12L20 20M28 12L20 20M20 20L12 28M20 20L28 28"
      stroke="url(#ccLogoGrad)"
      strokeWidth="3.2"
      strokeLinecap="round"
    />
    <circle cx="11" cy="11" r="4.2" fill="#0b111f" stroke="#3b82f6" strokeWidth="2.6" />
    <circle cx="29" cy="11" r="4.2" fill="#0b111f" stroke="#22d3ee" strokeWidth="2.6" />
    <circle cx="11" cy="29" r="4.2" fill="#0b111f" stroke="#22d3ee" strokeWidth="2.6" />
    <circle cx="29" cy="29" r="4.2" fill="#0b111f" stroke="#3b82f6" strokeWidth="2.6" />
    <circle cx="20" cy="20" r="3.6" fill="url(#ccLogoGrad)" />
  </svg>
);

export default BrandLogo;
