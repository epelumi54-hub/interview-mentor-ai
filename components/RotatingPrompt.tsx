"use client";

import { useEffect, useState } from "react";

const PROMPTS = [
  "Tell me about a time you disagreed with a decision.",
  "Walk me through how you'd approach this problem.",
  "What's the hardest bug you've had to track down?",
  "Why does this role interest you specifically?",
];

export default function RotatingPrompt() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setIndex((i) => (i + 1) % PROMPTS.length), 3200);
    return () => clearInterval(id);
  }, []);

  return (
    <p className="font-mono text-sm text-signal-bright transition-opacity duration-300" key={index}>
      “{PROMPTS[index]}”
    </p>
  );
}
