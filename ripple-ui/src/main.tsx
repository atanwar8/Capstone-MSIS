import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-500.css";
import "@fontsource/inter/latin-600.css";
import "./index.css";
import Gateway from "./roles/Gateway";
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Gateway />
  </React.StrictMode>,
);
