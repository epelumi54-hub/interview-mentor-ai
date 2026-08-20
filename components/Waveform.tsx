interface WaveformProps {
  bars?: number;
  className?: string;
  tone?: "signal" | "amber" | "paper";
  animate?: boolean;
}

const TONE_CLASSES: Record<NonNullable<WaveformProps["tone"]>, string> = {
  signal: "bg-signal-bright",
  amber: "bg-amber",
  paper: "bg-paper",
};

export default function Waveform({ bars = 5, className = "", tone = "signal", animate = true }: WaveformProps) {
  const heights = [0.4, 0.75, 1, 0.55, 0.85, 0.35, 0.9, 0.5];
  return (
    <div className={`flex items-end gap-[3px] ${className}`} aria-hidden="true">
      {Array.from({ length: bars }).map((_, i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full ${TONE_CLASSES[tone]} ${animate ? "animate-pulseBar" : ""}`}
          style={{
            height: `${16 * (heights[i % heights.length] + 0.4)}px`,
            animationDelay: `${i * 0.12}s`,
          }}
        />
      ))}
    </div>
  );
}
