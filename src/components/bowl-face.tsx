import { useId } from "react";
import type { BowlId } from "@/lib/bowls";
import { asset } from "@/lib/asset";

export function BowlFace({
  className = "w-48 sm:w-60",
  bowl,
}: {
  className?: string;
  bowl?: BowlId;
}) {
  const uid = useId().replace(/:/g, "");
  if (bowl) {
    return (
      <span className={`bowl-photo ${className}`} aria-hidden="true">
        <img src={asset(`/bowls/${bowl}.png`)} alt="" draggable={false} />
      </span>
    );
  }
  const metal = `metal-${uid}`;
  const well = `well-${uid}`;
  return (
    <svg viewBox="0 0 240 150" className={`bowl-face ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={metal} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#f3e2cf" />
          <stop offset="32%" stopColor="#d7a57a" />
          <stop offset="100%" stopColor="#6b4630" />
        </linearGradient>
        <radialGradient id={well} cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#24180f" />
          <stop offset="100%" stopColor="#070806" />
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="128" rx="74" ry="7" fill="#000" opacity=".28" />
      <path d="M46 78c10 36 36 50 74 50s64-14 74-50" fill={`url(#${metal})`} />
      <ellipse cx="120" cy="78" rx="90" ry="22" fill={`url(#${metal})`} />
      <ellipse cx="120" cy="76" rx="64" ry="14" fill={`url(#${well})`} />
      <ellipse
        cx="120"
        cy="68"
        rx="72"
        ry="7"
        fill="none"
        stroke="#f4ecdf"
        strokeOpacity=".7"
        strokeWidth="1.4"
      />
    </svg>
  );
}
