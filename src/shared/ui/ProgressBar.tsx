/** Avancement dans le texte (barre du haut, comme une page qui se remplit). */
export function ProgressBar({
  value,
  label,
}: {
  value: number;
  label: string;
}) {
  const percent = Math.round(value * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      className="h-4 flex-1 overflow-hidden rounded-full bg-border"
    >
      <div
        className="h-full origin-left rounded-full bg-success transition-transform duration-200 ease-out"
        style={{ transform: `scaleX(${value})` }}
      />
    </div>
  );
}
