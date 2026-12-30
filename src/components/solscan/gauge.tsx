export function Gauge({
  value,
  label,
  pending,
}: {
  value: number | null;
  label: string;
  pending?: boolean;
}) {
  const shown = value ?? 0;
  const radius = 42;
  const circ = 2 * Math.PI * radius;
  const dash = value == null ? 0 : (shown / 100) * circ;
  const tone =
    value == null ? "var(--color-faint)" : value >= 75 ? "var(--color-good)" : value >= 50 ? "var(--color-amber)" : "var(--color-ember)";
  return (
    <div className="relative grid size-40 place-items-center">
      <svg viewBox="0 0 100 100" className="size-40 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="var(--color-line)" strokeWidth="7" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={tone}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
        />
      </svg>
      {pending ? <span className="sweep pointer-events-none absolute inset-3 rounded-full border border-cyan/40" /> : null}
      <div className="absolute text-center">
        <div className="font-mono text-3xl font-semibold text-fg">{value == null ? "—" : value}</div>
        <div className="px-6 text-xs leading-tight text-muted">{label}</div>
      </div>
    </div>
  );
}
