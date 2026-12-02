import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App.tsx";
import "./index.css";
import { applyStoredTheme } from "./features/settings/useTheme";
import { CrashScreen } from "./features/errors/CrashScreen";
import { ErrorBoundary } from "./features/errors/ErrorBoundary";

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Élément #root introuvable dans index.html");

applyStoredTheme();

createRoot(rootElement).render(
  <StrictMode>
    <ErrorBoundary
      fallback={(error, reset) => <CrashScreen error={error} onReset={reset} />}
    >
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
