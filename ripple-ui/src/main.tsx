import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "./index.css";
import App from "./App";
import { Boot } from "./api/Boot";
// Stage 3: the workspace for the acting persona is loaded from the Ripple
// service before the app renders (src/api/live.ts); VITE_RIPPLE_API=off keeps
// the offline build on the bundled synthetic data.
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Boot>
      <App />
    </Boot>
  </React.StrictMode>,
);
