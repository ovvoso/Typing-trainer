import { Component, type ReactNode } from "react";
import { toError } from "./errors";

interface Props {
  children: ReactNode;
  /** Affiché à la place des enfants après une erreur ; `reset` réessaie. */
  fallback: (error: Error, reset: () => void) => ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Attrape les erreurs d'affichage des enfants (seul un composant classe le
 * permet) : https://react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary
 * React les signale déjà dans la console.
 */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: unknown): State {
    return { error: toError(error) };
  }

  private readonly reset = () => {
    this.setState({ error: null });
  };

  override render() {
    const { error } = this.state;
    return error ? this.props.fallback(error, this.reset) : this.props.children;
  }
}
