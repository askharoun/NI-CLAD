"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, CheckCheck, Clock3, RotateCcw } from "lucide-react";
import { HeatmapGrid } from "@/components/HeatmapGrid";
import { ProgressRing } from "@/components/ProgressRing";
import {
  clearQuizReport,
  clearSessionSnapshot,
  loadQuizReport,
} from "@/lib/sessionManager";
import type { QuestionRecord, QuizReport } from "@/types/quiz";

interface ResultsViewProps {
  questions: QuestionRecord[];
}

export function ResultsView({ questions }: ResultsViewProps) {
  const router = useRouter();
  const [report, setReport] = useState<QuizReport | null>(null);

  useEffect(() => {
    setReport(loadQuizReport());
  }, []);

  function handleRestart() {
    clearSessionSnapshot();
    clearQuizReport();
    router.push("/quiz");
  }

  if (!report) {
    return (
      <main className="app-shell results-shell">
        <section className="results-summary panel empty-state">
          <span className="eyebrow">No Saved Ledger</span>
          <h1>There isn&apos;t a completed sitting yet.</h1>
          <p className="muted-copy">
            Finish a session and the final report will be stored here for quick
            review.
          </p>
          <div className="results-actions">
            <Link className="button button-primary" href="/quiz">
              Start Quiz
            </Link>
            <Link className="button button-secondary" href="/">
              Back Home
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell results-shell">
      <header className="results-header">
        <div>
          <span className="eyebrow">Session Ledger</span>
          <h1>Review the sitting while the misses are still obvious.</h1>
          <p className="muted-copy">
            The heatmap marks what held and what still needs another pass before
            you trust it under pressure.
          </p>
        </div>
        <div className="results-actions">
          <button className="button button-primary" onClick={handleRestart} type="button">
            <RotateCcw size={18} />
            New Sprint
          </button>
          <Link className="button button-secondary" href="/">
            Home
          </Link>
        </div>
      </header>

      <div className="results-layout">
        <aside className="sidebar-stack">
          <section className="sidebar-card panel">
            <ProgressRing label="mastery reached" value={report.masteryRate} />
          </section>
          <section className="sidebar-card panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">Heatmap</span>
                <h2>Question Coverage</h2>
              </div>
              <BarChart3 size={20} />
            </div>
            <HeatmapGrid mastery={report.mastery} questions={questions} />
          </section>
        </aside>

        <section className="content-stack">
          <div className="results-grid">
            <article className="metric-card panel">
              <Clock3 size={20} />
              <strong>{formatDuration(report.durationMs)}</strong>
              <span>Total session duration</span>
            </article>
            <article className="metric-card panel">
              <CheckCheck size={20} />
              <strong>{Math.round(report.correctRate * 100)}%</strong>
              <span>Overall answer accuracy</span>
            </article>
            <article className="metric-card panel">
              <BarChart3 size={20} />
              <strong>{Math.round(report.masteryRate * 100)}%</strong>
              <span>Average mastery level</span>
            </article>
            <article className="metric-card panel">
              <RotateCcw size={20} />
              <strong>{report.attempts}</strong>
              <span>Total questions answered</span>
            </article>
          </div>

          <section className="results-summary panel">
            <span className="eyebrow">Phase Reached</span>
            <h2>{report.phaseReached === "final" ? "Final Boss cleared" : report.phaseReached}</h2>
            <p className="muted-copy">
              The result snapshot is stored locally. Starting a new sprint replaces the
              current report once you finish again.
            </p>
          </section>
        </section>
      </div>
    </main>
  );
}

function formatDuration(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}
