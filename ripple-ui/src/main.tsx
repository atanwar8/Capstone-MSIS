import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "./index.css";
import "./theme.css";
import { applyTheme, readTheme } from "./theme";
import Gateway from "./roles/Gateway";
import { Boot } from "./api/Boot";
// Stage 3: the workspace is loaded from the Ripple service before the app
// renders (src/api/live.ts); VITE_RIPPLE_API=off keeps the offline build on the
// bundled synthetic data. Role views (29 Sep 2026): the Gateway then opens the
// sign-in page and the signed-in role's view (roles/Gateway.tsx).
// 7 Oct 2026: the saved theme is applied before the first render (theme.tsx).
applyTheme(readTheme());
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Boot>
      <Gateway />
    </Boot>
  </React.StrictMode>,
);
