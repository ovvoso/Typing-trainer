import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "./ErrorBoundary";

// Active `act` hors d'une bibliothèque de test :
// https://react.dev/reference/react/act#setting-up-your-test-environment
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

let fail = true;
function Fragile() {
  if (fail) throw new Error("touche cassée");
  return <p>tout va bien</p>;
}

describe("ErrorBoundary", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("affiche le secours après une erreur, puis réessaie", () => {
    // React signale l'erreur attrapée dans la console : sans intérêt ici.
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const container = document.createElement("div");
    document.body.append(container);
    const root = createRoot(container);
    let retry: () => void = () => undefined;

    act(() => {
      root.render(
        <ErrorBoundary
          fallback={(error, reset) => {
            retry = reset;
            return <p>secours : {error.message}</p>;
          }}
        >
          <Fragile />
        </ErrorBoundary>,
      );
    });
    expect(container.textContent).toBe("secours : touche cassée");

    fail = false;
    act(() => {
      retry();
    });
    expect(container.textContent).toBe("tout va bien");
    act(() => {
      root.unmount();
    });
  });
});
