/** Subtle gold line-art mandala, used as a recurring background motif. Pure decoration — aria-hidden. */
// Rounded to avoid a last-digit float mismatch between server and client
// Math.sin/cos output, which React treats as a (harmless but noisy) hydration error.
function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export function Mandala({ className = "", size = 420 }: { className?: string; size?: number }) {
  const rings = [0.98, 0.8, 0.62, 0.44];
  const petals = 12;

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={className}
      aria-hidden
      style={{ color: "var(--gold)" }}
    >
      <g fill="none" stroke="currentColor" strokeOpacity={0.35} strokeWidth={0.6}>
        {rings.map((r) => (
          <circle key={r} cx={100} cy={100} r={r * 90} />
        ))}
        {Array.from({ length: petals }).map((_, i) => {
          const angle = (i / petals) * 2 * Math.PI;
          const x = round(100 + Math.cos(angle) * 90);
          const y = round(100 + Math.sin(angle) * 90);
          return <line key={i} x1={100} y1={100} x2={x} y2={y} />;
        })}
        {Array.from({ length: petals }).map((_, i) => {
          const angle = (i / petals) * 2 * Math.PI;
          const x = round(100 + Math.cos(angle) * 60);
          const y = round(100 + Math.sin(angle) * 60);
          return <circle key={i} cx={x} cy={y} r={10} />;
        })}
      </g>
    </svg>
  );
}
