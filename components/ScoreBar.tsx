interface ScoreBarProps {
  label: string;
  value: number;
}

function scoreColor(value: number): string {
  if (value >= 80) return "bg-signal";
  if (value >= 60) return "bg-amber";
  return "bg-red-400";
}

export default function ScoreBar({ label, value }: ScoreBarProps) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-slate">{label}</span>
        <span className="font-mono text-ink">{value}</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-line">
        <div
          className={`h-full rounded-full ${scoreColor(value)} transition-all`}
          style={{ width: `${Math.max(2, value)}%` }}
        />
      </div>
    </div>
  );
}
