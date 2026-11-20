/*
 * theme.tsx — dark or light (7 Oct 2026; palettes regenerated 16 Oct, tools/gen-theme.py).
 *
 * The theme is an attribute on <html> (data-theme="light"; dark is the
 * default and has no attribute), which switches the colour tokens in
 * theme.css. The choice is a per-browser convenience kept in localStorage;
 * main.tsx applies it before the first render so the page never flashes the
 * other theme. ThemeToggle is the sun / moon button in the top bars and on
 * the sign-in page; useTheme lets a component that draws its own colours
 * (the Overview's chart) follow the switch.
 */
import React, { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export type Theme = "dark" | "light";
const KEY = "ripple.theme";
const listeners = new Set<() => void>();

export function readTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function applyTheme(t: Theme) {
  if (t === "light") document.documentElement.dataset.theme = "light";
  else delete document.documentElement.dataset.theme;
}

export function setTheme(t: Theme) {
  try {
    localStorage.setItem(KEY, t);
  } catch {}
  applyTheme(t);
  listeners.forEach((f) => f());
}

export function useTheme(): Theme {
  const [t, setT] = useState<Theme>(readTheme);
  useEffect(() => {
    const f = () => setT(readTheme());
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  }, []);
  return t;
}

/*
 * A grey written in code (a chart's grid, axis or line) in the current theme,
 * by the same rule tools/gen-theme.py writes into theme.css (16 Oct 2026): in
 * dark the grey is exactly its original value (no tint); in light, surfaces up
 * to #1d become the page and white cards, hairlines up to #40 become light
 * greys, and text greys are pulled toward the near-black ink. The on-track status grey #737373 keeps its
 * value in both themes.
 */
const hex = (v: number) => "#" + Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0").repeat(3);
const lightLevel = (v: number) =>
  v <= 0x1d ? (v <= 0x0b ? 0xf5 : v >= 0x17 ? 0xff : 0xf5 + ((v - 0x0b) * 10) / 12) : v <= 0x40 ? 0xf0 - ((v - 0x1d) * 0x18) / 0x23 : 0x1d + (0xff - v) * 0.5;
export function grey(code: string, t: Theme): string {
  const h = code.replace("#", ""),
    v = parseInt(h.length === 3 ? h[0] + h[0] : h.slice(0, 2), 16);
  if (v === 0x73) return "#737373";
  return hex(t === "dark" ? v : lightLevel(v));
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const t = useTheme(),
    next = t === "dark" ? "light" : "dark";
  return (
    <button
      className={"theme-toggle " + className}
      aria-label={`Switch to ${next} mode`}
      title={`Switch to ${next} mode`}
      onClick={() => setTheme(next)}
    >
      {t === "dark" ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
