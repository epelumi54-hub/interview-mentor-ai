import Link from "next/link";
import Waveform from "@/components/Waveform";
import RotatingPrompt from "@/components/RotatingPrompt";

const FEATURES = [
  {
    title: "AI-powered interviews",
    body: "Every session is conducted live by an AI interviewer that asks real follow-up questions instead of reading from a script.",
  },
  {
    title: "Personalized questions",
    body: "Paste any job description and the questions are built around its actual skills, tools, and responsibilities.",
  },
  {
    title: "Performance analysis",
    body: "Every answer is scored on communication, technical depth, clarity, and relevance — not just a pass/fail.",
  },
  {
    title: "Interview reports",
    body: "Walk away with a full breakdown: strengths, weak spots, your best answers, and what to practice next.",
  },
];

const STEPS = [
  { label: "Paste", body: "Drop in a job description and a few details about the role." },
  { label: "Practice", body: "Answer one question at a time from an interviewer that adapts as you talk." },
  { label: "Improve", body: "Get a scored report you can act on before the real thing." },
];

const TESTIMONIALS = [
  { quote: "It asked a follow-up I genuinely wasn't ready for. That's exactly what I needed.", name: "Early tester" },
  { quote: "The report was more useful than the debrief I got after my actual interview.", name: "Early tester" },
  { quote: "Felt like practicing with a friend who actually works in the industry.", name: "Early tester" },
];

const FAQS = [
  {
    q: "Do I need a real job posting?",
    a: "Any job description works — a live posting, an old one, or a role you're aiming for eventually.",
  },
  {
    q: "How long does a session take?",
    a: "Pick 10, 20, or 30 minutes when you start. You can also end early and still get a report.",
  },
  {
    q: "Is this free right now?",
    a: "Yes — this build is for early testing with friends, so there's no payment step yet.",
  },
];

export default function LandingPage() {
  return (
    <div>
      <section className="relative overflow-hidden bg-ink text-paper">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <div className="mb-6 flex items-center gap-3">
              <Waveform bars={6} tone="paper" />
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-paper/60">Live mock interview</span>
            </div>
            <h1 className="font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              Practice the interview,
              <br />
              not just the answers.
            </h1>
            <p className="mt-6 max-w-md text-base text-paper/70">
              Paste a job description. An AI interviewer builds a real session around it, asks one question at a
              time, and pushes back when your answer needs more. Then you get a report worth reading.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/signup" className="btn-primary">
                Start practicing — it's free
              </Link>
              <Link href="/login" className="text-sm font-medium text-paper/80 hover:text-paper">
                I already have an account
              </Link>
            </div>
          </div>

          <div className="rounded-lg border border-paper/15 bg-paper/5 p-6 backdrop-blur">
            <div className="mb-4 flex items-center justify-between text-xs text-paper/50">
              <span className="font-mono">INTERVIEWER</span>
              <Waveform bars={4} tone="amber" className="h-3" />
            </div>
            <RotatingPrompt />
            <div className="mt-6 h-px bg-paper/10" />
            <p className="mt-6 text-xs text-paper/40">
              Questions regenerate for every job description — this is a live preview, not a fixed script.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">What you get</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="card">
              <h3 className="text-lg font-semibold text-ink">{f.title}</h3>
              <p className="mt-2 text-sm text-slate">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-ink-soft/5 border-y border-line">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">How it works</h2>
          <div className="mt-10 grid gap-10 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.label}>
                <span className="font-mono text-sm text-signal">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-lg font-semibold">{s.label}</h3>
                <p className="mt-2 text-sm text-slate">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">From early testers</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <div key={i} className="card">
              <p className="text-sm italic text-ink">"{t.quote}"</p>
              <p className="mt-4 text-xs font-medium text-slate">{t.name}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-line bg-ink-soft/5">
        <div className="mx-auto max-w-3xl px-6 py-20">
          <h2 className="font-display text-2xl font-semibold sm:text-3xl">Questions</h2>
          <div className="mt-8 divide-y divide-line">
            {FAQS.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="cursor-pointer list-none text-sm font-medium text-ink">
                  {f.q}
                </summary>
                <p className="mt-2 text-sm text-slate">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20 text-center">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">Ready for a real practice round?</h2>
        <Link href="/signup" className="btn-primary mt-6 inline-flex">
          Create your free account
        </Link>
      </section>
    </div>
  );
}
