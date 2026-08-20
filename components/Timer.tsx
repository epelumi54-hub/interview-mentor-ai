"use client";

import { useEffect, useState } from "react";

interface TimerProps {
  totalSeconds: number;
  running: boolean;
}

function formatTime(seconds: number): string {
  const m = Math.floor(Math.max(0, seconds) / 60);
  const s = Math.max(0, seconds) % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function Timer({ totalSeconds, running }: TimerProps) {
  const [remaining, setRemaining] = useState(totalSeconds);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setRemaining((r) => Math.max(0, r - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const isLow = remaining <= 60 && running;

  return (
    <span className={`font-mono text-sm ${isLow ? "text-red-500" : "text-slate"}`}>{formatTime(remaining)}</span>
  );
}
