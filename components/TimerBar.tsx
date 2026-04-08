import { getPhaseLabel } from "@/lib/spacedRepetition";
import type { QuizPhase } from "@/types/quiz";

interface TimerBarProps {
  elapsedMs: number;
  totalMs: number;
  phase: QuizPhase;
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function TimerBar({ elapsedMs, totalMs, phase }: TimerBarProps) {
  const progress = Math.min(1, elapsedMs / totalMs);
  const remainingMs = totalMs - elapsedMs;

  return (
    <div className="timer-bar panel">
      <div className="timer-meta">
        <div>
          <span className="eyebrow">Timer</span>
          <strong>{formatDuration(remainingMs)}</strong>
        </div>
        <div className="timer-phase">
          <span className="eyebrow">Current Phase</span>
          <strong>{getPhaseLabel(phase)}</strong>
        </div>
      </div>
      <div className="timer-track" aria-hidden="true">
        <div
          className="timer-fill"
          style={{ width: `${Math.max(5, progress * 100)}%` }}
        />
      </div>
      <div className="timer-marker-row" aria-hidden="true">
        <span className="timer-marker">15m mark</span>
        <span className="timer-marker">45m mark</span>
      </div>
    </div>
  );
}
