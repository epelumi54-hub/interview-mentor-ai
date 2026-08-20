import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#121A19",
        "ink-soft": "#1B2624",
        paper: "#F7F4EE",
        signal: "#22795F",
        "signal-bright": "#2E9E7C",
        amber: "#D9A441",
        slate: "#4B5C5A",
        line: "#E1DCCF",
      },
      fontFamily: {
        display: ["var(--font-display)", "serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      keyframes: {
        pulseBar: {
          "0%, 100%": { transform: "scaleY(0.3)" },
          "50%": { transform: "scaleY(1)" },
        },
      },
      animation: {
        pulseBar: "pulseBar 1.2s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
