import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { installDevLog } from "./lib/devlog";
import "./styles/index.css";

installDevLog(
  new URLSearchParams(window.location.search).get("view") === "settings"
    ? "settings"
    : "island",
);

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
