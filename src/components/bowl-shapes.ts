import type { BowlId } from "@/lib/bowls";

export type Shape = {
  /** raggio piede, pancia, bordo; altezza totale; quota della pancia (0-1); spessore parete */
  foot: number;
  belly: number;
  rim: number;
  h: number;
  bellyAt: number;
  wall: number;
  color: string;
  rough: number;
  bump: number;
  pedestal?: boolean;
};

export const SHAPES: Record<BowlId, Shape> = {
  ultabati: { foot: 0.3, belly: 0.86, rim: 0.78, h: 0.55, bellyAt: 0.55, wall: 0.05, color: "#7d5430", rough: 0.5, bump: 0.5 },
  jambati: { foot: 0.32, belly: 0.9, rim: 0.88, h: 0.6, bellyAt: 0.6, wall: 0.035, color: "#d2a35f", rough: 0.36, bump: 1.6 },
  lingam: { foot: 0.3, belly: 0.9, rim: 0.82, h: 0.66, bellyAt: 0.5, wall: 0.03, color: "#e9a64e", rough: 0.26, bump: 0.2 },
  thadobati: { foot: 0.38, belly: 0.9, rim: 0.86, h: 0.62, bellyAt: 0.55, wall: 0.03, color: "#ddb050", rough: 0.32, bump: 0.45 },
  manipuri: { foot: 0.5, belly: 1.02, rim: 1.0, h: 0.46, bellyAt: 0.45, wall: 0.03, color: "#bd8d50", rough: 0.4, bump: 0.5 },
  mani: { foot: 0.4, belly: 0.94, rim: 0.86, h: 0.58, bellyAt: 0.5, wall: 0.045, color: "#ddbd60", rough: 0.28, bump: 0.3 },
  naga: { foot: 0.34, belly: 0.62, rim: 0.56, h: 0.34, bellyAt: 0.45, wall: 0.028, color: "#d9b45e", rough: 0.27, bump: 0.2, pedestal: true },
};

