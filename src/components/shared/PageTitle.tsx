import React from "react";

interface PageTitleProps {
  primary: string;
  secondary: string;
  className?: string;
}

/** Shared dashboard module heading matching iWMS PageTitle structure */
export default function PageTitle({ primary, secondary, className = "" }: PageTitleProps) {
  return (
    <h2 className={`text-xl font-bold ${className}`}>
      <span className="text-[#06b6d4]">{primary}</span>{" "}
      <span className="text-[#808080]">{secondary}</span>
    </h2>
  );
}
