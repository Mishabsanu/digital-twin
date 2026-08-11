import React from "react";

interface LogoProps {
  symbolOnly?: boolean;
  size?: number;
  theme?: "light" | "dark" | "cyan";
  className?: string;
}

export default function Logo({
  symbolOnly = false,
  size = 36,
  theme = "light",
  className = "",
}: LogoProps) {
  const cyanPrimary = "#06b6d4";
  const cyanDark = "#0891b2";
  const brandGray = "#808080";

  let textColor = theme === "dark" ? "#ffffff" : "#1e293b";
  let subTextColor = "#0891b2";

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      {/* SVG Isometric Cube Logo */}
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="cyanGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67e8f9" />
            <stop offset="50%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#0891b2" />
          </linearGradient>
          <linearGradient id="grayGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#b3b3b3" />
            <stop offset="50%" stopColor="#808080" />
            <stop offset="100%" stopColor="#595959" />
          </linearGradient>
        </defs>

        {/* Outer Shield Outline */}
        <polygon
          points="50,5 90,28 90,72 50,95 10,72 10,28"
          stroke={cyanPrimary}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.5"
        />

        {/* 3D Isometric Cube representation */}
        <g>
          {/* Top Face */}
          <polygon points="50,22 76,35 50,48 24,35" fill="url(#cyanGrad)" />
          {/* Left Face */}
          <polygon points="24,39 48,51 48,77 24,65" fill="url(#grayGrad)" />
          {/* Right Face */}
          <polygon points="52,51 76,39 76,65 52,77" fill="url(#cyanGrad)" />
          {/* Logistics Arrow */}
          <path
            d="M 45 40 L 55 40 L 55 54 L 62 54 L 50 66 L 38 54 L 45 54 Z"
            fill="#ffffff"
            opacity="0.95"
          />
        </g>
      </svg>

      {/* Brand Typography */}
      {!symbolOnly && (
        <div className="flex flex-col">
          <span
            className="text-base font-black tracking-wider leading-none"
            style={{ color: textColor }}
          >
            VENSHA
          </span>
          <span
            className="text-[10px] font-black tracking-widest uppercase leading-none mt-1"
            style={{ color: subTextColor }}
          >
            DIGITAL TWIN
          </span>
        </div>
      )}
    </div>
  );
}
