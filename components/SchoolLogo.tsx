import React from "react";

export function SchoolLogo({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Logo SDN Jatinegara Kaum 07"
    >
      <path
        d="M32 4L8 13V30C8 45.2 18.2 56.8 32 60C45.8 56.8 56 45.2 56 30V13L32 4Z"
        fill="#DC2626"
        stroke="#FFFFFF"
        strokeWidth="3"
      />
      <path
        d="M12 30H52V31C52 43.2 43.6 52.8 32 55.8C20.4 52.8 12 43.2 12 31V30Z"
        fill="#FFFFFF"
      />
      <path d="M12 16L32 8.5L52 16V30H12V16Z" fill="#DC2626" />
      <text
        x="32"
        y="25"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        SDN
      </text>
      <text
        x="32"
        y="45"
        textAnchor="middle"
        fill="#B91C1C"
        fontSize="11"
        fontWeight="800"
        fontFamily="sans-serif"
      >
        JK07
      </text>
    </svg>
  );
}
