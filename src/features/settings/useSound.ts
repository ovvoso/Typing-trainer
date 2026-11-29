import { useCallback, useEffect, useRef, useState } from "react";
import { createPreference } from "../../shared/storage";

const soundPreference = createPreference(
  "sound",
  "true",
  (value): value is "true" | "false" => value === "true" || value === "false",
);

/**
 * Sons de frappe générés à la volée (Web Audio API) — aucun fichier requis.
 * Un clic court pour une bonne touche, un son plus grave pour une erreur.
 */
export function useSound() {
  const [enabled, setEnabled] = useState(
    () => soundPreference.load() === "true",
  );
  const ctxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    soundPreference.save(enabled ? "true" : "false");
  }, [enabled]);

  const ensureCtx = useCallback(() => {
    ctxRef.current ??= new AudioContext();
    if (ctxRef.current.state === "suspended") {
      void ctxRef.current.resume();
    }
    return ctxRef.current;
  }, []);

  const blip = useCallback(
    (freq: number, duration: number, type: OscillatorType, gain: number) => {
      const ctx = ensureCtx();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = type;
      // Petite variation de hauteur pour un rendu moins robotique.
      osc.frequency.value = freq * (0.94 + Math.random() * 0.12);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(gain, now + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(env).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },
    [ensureCtx],
  );

  const play = useCallback(
    (correct: boolean) => {
      if (!enabled) return;
      if (correct) blip(660, 0.06, "triangle", 0.06);
      else blip(160, 0.12, "square", 0.05);
    },
    [enabled, blip],
  );

  const toggle = useCallback(() => {
    setEnabled((v) => !v);
  }, []);

  return { enabled, toggle, play };
}
