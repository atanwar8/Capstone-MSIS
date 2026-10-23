// Ripple's mark from the app's sidebar: three waves in a rounded square.
import React from "react";
import { C } from "../theme";

export const Logo: React.FC<{ size?: number }> = ({ size = 140 }) => (
  <svg width={size} height={size} viewBox="0 0 100 100">
    <rect x={2} y={2} width={96} height={96} rx={24} fill={C.ink} />
    {[34, 50, 66].map((y) => (
      <path key={y} d={`M24 ${y} q6.5 -7 13 0 t13 0 t13 0 t13 0`} stroke="#fff" strokeWidth={5.5} strokeLinecap="round" fill="none" />
    ))}
  </svg>
);
