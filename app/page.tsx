import Link from "next/link";
import { ArrowRight, Gauge, Hourglass, Layers3 } from "lucide-react";
import { getQuestionCount } from "@/lib/questionParser";

const PHASES = [
  {
    title: "Flash Exposure",
    copy: "See all 40 questions quickly and establish first-pass recall.",
  },
  {
    title: "Adaptive Drill",
    copy: "Weak questions cycle back faster, especially diagram-heavy items.",
  },
  {
    title: "Final Boss",
    copy: "Clear every question cleanly before the session is considered complete.",
  },
];

export default function HomePage() {
  const questionCount = getQuestionCount();

  return (
    <main className="app-shell home-shell">
      <section className="hero panel">
        <div className="hero-copy">
          <span className="eyebrow">Private Study Ledger</span>
          <h1>Train the CLAD sample exam in a room built for focus.</h1>
          <p className="hero-text">
            The official sample paper is recut into a single-session drill with
            adaptive resurfacing, original diagrams, and a final mastery round.
            Weak questions return quickly. Strong ones earn their distance.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/quiz">
              Start Study Sprint
              <ArrowRight size={18} />
            </Link>
            <Link className="button button-secondary" href="/results">
              Open Last Results
            </Link>
          </div>
        </div>

        <div className="hero-stats">
          <div className="stat-card">
            <Layers3 size={20} />
            <strong>{questionCount} Official Questions</strong>
            <span>Parsed directly from the NI sample exam PDF.</span>
          </div>
          <div className="stat-card">
            <Hourglass size={20} />
            <strong>One-Hour Sitting</strong>
            <span>Timed phases with a strict final clearance pass.</span>
          </div>
          <div className="stat-card">
            <Gauge size={20} />
            <strong>Adaptive Recall</strong>
            <span>Session weighting tuned to keep weak material in circulation.</span>
          </div>
        </div>
      </section>

      <section className="phase-grid">
        {PHASES.map((phase, index) => (
          <article className="panel phase-card" key={phase.title}>
            <span className="phase-index">0{index + 1}</span>
            <h2>{phase.title}</h2>
            <p>{phase.copy}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
