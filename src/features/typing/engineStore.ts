import { engineReducer, type EngineAction, type EngineState } from "./engine";

/**
 * Conteneur minimal autour du moteur, compatible `useSyncExternalStore`.
 *
 * L'état courant est lisible à tout moment (`getState`), y compris depuis un
 * gestionnaire d'événement, sans attendre un rendu React.
 */
export interface EngineStore {
  getState: () => EngineState;
  /** Applique une action et renvoie l'état précédent et le nouvel état. */
  dispatch: (action: EngineAction) => {
    prev: EngineState;
    next: EngineState;
  };
  subscribe: (listener: () => void) => () => void;
}

export function createEngineStore(initial: EngineState): EngineStore {
  let state = initial;
  const listeners = new Set<() => void>();

  return {
    getState: () => state,
    dispatch(action) {
      const prev = state;
      const next = engineReducer(prev, action);
      if (next !== prev) {
        state = next;
        for (const listener of listeners) listener();
      }
      return { prev, next };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
