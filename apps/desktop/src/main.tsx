import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";

async function start() {
  // In a plain browser during development, stand in for the Tauri backend. It must be in
  // place before the app's modules load, since they subscribe to backend events at import
  if (import.meta.env.DEV && !("__TAURI_INTERNALS__" in window)) {
    await import("./devMock");
  }
  const { default: App } = await import("./App");
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

start();
