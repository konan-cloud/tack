import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

// Prevent the browser's native save dialog globally.
// Ctrl+S / Cmd+S is handled by Monaco's addCommand API and FilePreview's keydown handler.
window.addEventListener(
  "keydown",
  e => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") {
      e.preventDefault();
    }
  },
  { capture: true },
);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
