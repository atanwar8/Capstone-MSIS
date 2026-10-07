/*
 * theme.tsx — dark or light (7 Oct 2026).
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
 * A grey written in code (a chart's grid, axis or line) in the current
 * theme, by the same rule theme.css applies to the stylesheets: surfaces up
 * to #1d get lighter as they rise, brighter greys invert.
 */
export function grey(hex: string, t: Theme): string {
  if (t === "dark") return hex;
  const h = hex.replace("#", ""),
    v = parseInt(h.length === 3 ? h[0] + h[0] : h.slice(0, 2), 16),
    l = v <= 0x1d ? Math.min(255, Math.round(0xf2 + (v - 0x0b) * (13 / 12))) : 255 - v;
  return "#" + l.toString(16).padStart(2, "0").repeat(3);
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
