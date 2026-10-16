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
import { Analytics } from "@vercel/analytics/react";
// Stage 3: the workspace is loaded from the Ripple service before the app
// renders (src/api/live.ts); VITE_RIPPLE_API=off keeps the offline build on the
// bundled synthetic data. Role views (29 Sep 2026): the Gateway then opens the
// sign-in page and the signed-in role's view (roles/Gateway.tsx).
// 7 Oct 2026: the saved theme is applied before the first render (theme.tsx).
applyTheme(readTheme());

// 15 Oct 2026: Agentation, the visual feedback toolbar for agents
// (https://www.agentation.com/install), is a development aid only. It is loaded
// lazily behind import.meta.env.DEV, so `npm run dev` shows it and the
// production build on Vercel neither renders nor bundles it. Notes left with it
// stay in the browser (copy them into an agent), or, when the dev server is
// started with VITE_AGENTATION_ENDPOINT=http://localhost:4747, sync to the local
// Agentation MCP server so an agent can read them. Without that variable the
// toolbar makes no network calls at all; nothing leaves the machine either way.
const agentationEndpoint = import.meta.env.VITE_AGENTATION_ENDPOINT || undefined;
const Agentation = import.meta.env.DEV
  ? React.lazy(() => import("agentation").then((m) => ({ default: () => <m.Agentation endpoint={agentationEndpoint} /> })))
  : null;

// 15 Oct 2026: Vercel Web Analytics counts page views on the deployed site
// (vercel.com → MSIS Capstone → Analytics). It sends no cookies and nothing
// about the synthetic workspace; locally it stays in debug mode and sends nothing.
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Boot>
      <Gateway />
    </Boot>
    <Analytics />
    {Agentation && (
      <React.Suspense fallback={null}>
        <Agentation />
      </React.Suspense>
    )}
  </React.StrictMode>,
);
