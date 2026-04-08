"use client";

import Link from "next/link";
import { useEffect, useMemo, useReducer, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Keyboard, RotateCcw, Trophy, Zap } from "lucide-react";
import { AnswerChoice } from "@/components/AnswerChoice";
import { HeatmapGrid } from "@/components/HeatmapGrid";
import { ProgressRing } from "@/components/ProgressRing";
import { QuestionCard } from "@/components/QuestionCard";
import { ResultsModal } from "@/components/ResultsModal";
import { TimerBar } from "@/components/TimerBar";
import {
  createShuffledQuestionOrder,
  createInitialMastery,
  evaluateAnswer,
  applyAttemptToMastery,
  buildAttemptRecord,
  getCorrectRate,
  getMasteryRate,
  getPhaseLabel,
  normalizeSelection,
  pickAdaptiveQuestion,
  reinsertQuestionTwoCardsLater,
  shouldEnterFinalRound,
} from "@/lib/spacedRepetition";
import {
  clearQuizReport,
  clearSessionSnapshot,
  loadSessionSnapshot,
  saveQuizReport,
  saveSessionSnapshot,
} from "@/lib/sessionManager";
import {
  ANSWER_LETTERS,
  type AnswerEvaluation,
  type AnswerLetter,
  type AttemptRecord,
  type MasteryMap,
  type QuestionRecord,
  type QuizReport,
  type QuizSessionSnapshot,
} from "@/types/quiz";

const SESSION_VERSION = 1;
const TOTAL_SESSION_MS = 60 * 60 * 1000;

type SessionAction =
  | { type: "hydrate"; snapshot: QuizSessionSnapshot }
  | { type: "reset"; snapshot: QuizSessionSnapshot }
  | {
      type: "submit";
      now: number;
      question: QuestionRecord;
      evaluation: AnswerEvaluation;
    }
  | { type: "continue"; now: number; questions: QuestionRecord[] };

interface QuizExperienceProps {
  questions: QuestionRecord[];
}

export function QuizExperience({ questions }: QuizExperienceProps) {
  const router = useRouter();
  const [isReady, setIsReady] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [selection, setSelection] = useState<AnswerLetter[]>([]);
  const [isRouting, startTransition] = useTransition();
  const completionHandledRef = useRef(false);

  const [session, dispatch] = useReducer(
    sessionReducer,
    questions,
    createServerSafeSessionSnapshot,
  );

  const questionMap = useMemo(
    () => new Map(questions.map((question) => [question.id, question])),
    [questions],
  );
  const currentQuestion = questionMap.get(session.currentQuestionId) ?? questions[0];

  useEffect(() => {
    const savedSnapshot = loadSessionSnapshot();
    if (
      savedSnapshot &&
      savedSnapshot.version === SESSION_VERSION &&
      isValidSessionSnapshot(savedSnapshot, questions)
    ) {
      dispatch({ type: "hydrate", snapshot: savedSnapshot });
    } else {
      dispatch({ type: "reset", snapshot: createFreshSessionSnapshot(questions) });
    }

    setIsReady(true);
  }, [questions]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    setSelection([]);
  }, [session.currentQuestionId, session.lastFeedback]);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    if (session.completedAt) {
      clearSessionSnapshot();
      return;
    }

    saveSessionSnapshot(session);
  }, [isReady, session]);

  useEffect(() => {
    if (!isReady || !session.completedAt || completionHandledRef.current) {
      return;
    }

    completionHandledRef.current = true;
    saveQuizReport(buildQuizReport(session, questions));
    clearSessionSnapshot();

    startTransition(() => {
      router.push("/results");
    });
  }, [isReady, questions, router, session, startTransition]);

  useEffect(() => {
    function handleKeyboardShortcut(event: KeyboardEvent) {
      if (event.repeat) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        if (session.lastFeedback) {
          handleContinue();
        } else if (selection.length > 0) {
          handleSubmit();
        }
        return;
      }

      if (event.key === "Enter" && !session.lastFeedback && selection.length > 0) {
        event.preventDefault();
        handleSubmit();
        return;
      }

      const shortcutIndex = Number(event.key);
      if (shortcutIndex >= 1 && shortcutIndex <= 4 && !session.lastFeedback) {
        event.preventDefault();
        const answer = ANSWER_LETTERS[shortcutIndex - 1];
        handleChoiceSelect(answer);
      }
    }

    window.addEventListener("keydown", handleKeyboardShortcut);
    return () => window.removeEventListener("keydown", handleKeyboardShortcut);
  }, [selection, session.lastFeedback, currentQuestion]);

  function handleChoiceSelect(answer: AnswerLetter) {
    if (session.lastFeedback) {
      return;
    }

    setSelection((currentSelection) => {
      if (!currentQuestion.isMultiSelect) {
        return [answer];
      }

      return currentSelection.includes(answer)
        ? currentSelection.filter((item) => item !== answer)
        : [...currentSelection, answer];
    });
  }

  function handleSubmit() {
    const nextSelection = normalizeSelection(selection);
    if (!currentQuestion || nextSelection.length === 0 || session.lastFeedback) {
      return;
    }

    dispatch({
      type: "submit",
      now: Date.now(),
      question: currentQuestion,
      evaluation: evaluateAnswer(nextSelection, currentQuestion.correctAnswers),
    });
  }

  function handleContinue() {
    if (!session.lastFeedback) {
      return;
    }

    dispatch({ type: "continue", now: Date.now(), questions });
  }

  function handleReset() {
    completionHandledRef.current = false;
    clearSessionSnapshot();
    clearQuizReport();
    dispatch({ type: "reset", snapshot: createFreshSessionSnapshot(questions) });
    setSelection([]);
  }

  const masteryRate = getMasteryRate(session.mastery);
  const correctRate = getCorrectRate(session.attempts);
  const elapsedMs = now - session.startedAt;
  const flashSeenCount = Object.values(session.mastery).filter(
    (entry) => entry.seenInFlash,
  ).length;
  const finalRemainingCount =
    session.phase === "final" && !session.completedAt
      ? session.finalQueue.length + 1
      : questions.length;

  if (!isReady || !currentQuestion || session.startedAt === 0) {
    return (
      <main className="app-shell quiz-shell">
        <section className="panel sidebar-card loading-card">
          <span className="eyebrow">Preparing Session</span>
          <h1>Loading the study set...</h1>
          <p className="muted-copy">
            Building the question queue, diagrams, and saved progress.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell quiz-shell">
      <header className="quiz-header">
        <div>
          <span className="eyebrow">Private Study Session</span>
          <h1>Work the paper until nothing slips.</h1>
          <p className="muted-copy">
            The official CLAD sample questions, original diagrams, and a strict
            recall loop. Nothing ornamental in the workflow, only repetition.
          </p>
        </div>
        <div className="quiz-actions">
          <Link className="button button-secondary" href="/">
            Home
          </Link>
          <button className="button button-ghost" onClick={handleReset} type="button">
            <RotateCcw size={18} />
            Reset Session
          </button>
        </div>
      </header>

      <div className="quiz-layout">
        <aside className="sidebar-stack">
          <TimerBar elapsedMs={elapsedMs} phase={session.phase} totalMs={TOTAL_SESSION_MS} />

          <section className="sidebar-card panel">
            <ProgressRing label="overall mastery" value={masteryRate} />
            <div className="inline-stats">
              <div className="inline-stat">
                <span className="eyebrow">Accuracy</span>
                <strong>{Math.round(correctRate * 100)}%</strong>
              </div>
              <div className="inline-stat">
                <span className="eyebrow">Attempts</span>
                <strong>{session.attempts.length}</strong>
              </div>
              <div className="inline-stat">
                <span className="eyebrow">Current Phase</span>
                <strong>{getPhaseLabel(session.phase)}</strong>
              </div>
              <div className="inline-stat">
                <span className="eyebrow">
                  {session.phase === "flash"
                    ? "Flash Seen"
                    : session.phase === "adaptive"
                      ? "Weak Queue"
                      : "Final Left"}
                </span>
                <strong>
                  {session.phase === "flash"
                    ? `${flashSeenCount}/${questions.length}`
                    : session.phase === "adaptive"
                      ? `${Math.round((1 - masteryRate) * questions.length)} active`
                      : finalRemainingCount}
                </strong>
              </div>
            </div>
          </section>

          <section className="sidebar-card panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">Heatmap</span>
                <h2>Mastery Map</h2>
              </div>
              <Trophy size={20} />
            </div>
            <HeatmapGrid
              currentQuestionId={session.currentQuestionId}
              mastery={session.mastery}
              questions={questions}
            />
          </section>

          <section className="sidebar-card panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">Shortcuts</span>
                <h2>Keyboard Flow</h2>
              </div>
              <Keyboard size={20} />
            </div>
            <ul className="shortcut-list">
              <li>
                <strong>1-4</strong>
                <span>Select or toggle answers</span>
              </li>
              <li>
                <strong>Enter</strong>
                <span>Submit the current answer</span>
              </li>
              <li>
                <strong>Space</strong>
                <span>Submit or move past feedback</span>
              </li>
            </ul>
          </section>
        </aside>

        <section className="content-stack">
          <QuestionCard
            phaseLabel={getPhaseLabel(session.phase)}
            question={currentQuestion}
          />

          <section className="answers-panel panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">Answer Set</span>
                <h2>
                  {currentQuestion.isMultiSelect
                    ? "Select every correct answer."
                    : "Choose the best answer."}
                </h2>
              </div>
              <Zap size={20} />
            </div>

            {ANSWER_LETTERS.map((answer) => {
              const choiceText = currentQuestion.choices[answer];
              const isSelected = selection.includes(answer);
              const correctAnswers = session.lastFeedback?.correctAnswers ?? [];
              const isCorrect = Boolean(
                session.lastFeedback && correctAnswers.includes(answer),
              );
              const isIncorrect = Boolean(
                session.lastFeedback &&
                  isSelected &&
                  !correctAnswers.includes(answer),
              );

              return (
                <AnswerChoice
                  answer={answer}
                  imagePath={currentQuestion.images.choiceImages[answer] ?? null}
                  isCorrect={isCorrect}
                  isDisabled={Boolean(session.lastFeedback)}
                  isIncorrect={isIncorrect}
                  isMultiSelect={currentQuestion.isMultiSelect}
                  isSelected={isSelected}
                  key={answer}
                  onSelect={handleChoiceSelect}
                  text={choiceText}
                />
              );
            })}

            <div className="answer-submit-row">
              <button
                className="button button-primary"
                disabled={selection.length === 0 || Boolean(session.lastFeedback)}
                onClick={handleSubmit}
                type="button"
              >
                Submit Answer
              </button>
              <p className="quiz-note">
                Space submits when an answer is selected and continues after feedback.
              </p>
            </div>
          </section>
        </section>
      </div>

      <ResultsModal feedback={session.lastFeedback} onContinue={handleContinue} />
      {isRouting ? <p className="quiz-note">Preparing results...</p> : null}
    </main>
  );
}

function sessionReducer(
  state: QuizSessionSnapshot,
  action: SessionAction,
): QuizSessionSnapshot {
  switch (action.type) {
    case "hydrate":
    case "reset":
      return action.snapshot;
    case "submit": {
      const nextMastery: MasteryMap = {
        ...state.mastery,
        [action.question.id]: applyAttemptToMastery(
          state.mastery[action.question.id],
          action.evaluation,
          action.now,
          {
            markSeenInFlash: state.phase === "flash",
            markFinalBossCleared:
              state.phase === "final" && action.evaluation.wasCorrect,
            visualWeight: action.question.hasVisualAid,
          },
        ),
      };
      const nextAttempts: AttemptRecord[] = [
        ...state.attempts,
        buildAttemptRecord(
          action.question.id,
          action.evaluation,
          state.phase,
          action.now,
        ),
      ];
      const nextFinalQueue =
        state.phase === "final" && !action.evaluation.wasCorrect
          ? reinsertQuestionTwoCardsLater(state.finalQueue, action.question.id)
          : state.finalQueue;

      return {
        ...state,
        mastery: nextMastery,
        attempts: nextAttempts,
        finalQueue: nextFinalQueue,
        lastFeedback: {
          ...action.evaluation,
          questionId: action.question.id,
          phase: state.phase,
        },
      };
    }
    case "continue":
      return continueSession(state, action.questions, action.now);
    default:
      return state;
  }
}

function continueSession(
  state: QuizSessionSnapshot,
  questions: QuestionRecord[],
  now: number,
): QuizSessionSnapshot {
  if (!state.lastFeedback) {
    return state;
  }

  const enterFinalRound = shouldEnterFinalRound(state.startedAt, now, state.mastery);

  if (state.phase === "flash") {
    if (state.flashQueue.length > 0) {
      const [nextQuestionId, ...remainingQueue] = state.flashQueue;
      return {
        ...state,
        currentQuestionId: nextQuestionId,
        flashQueue: remainingQueue,
        recentQuestionIds: pushRecentQuestion(state.recentQuestionIds, nextQuestionId),
        lastFeedback: null,
      };
    }

    if (enterFinalRound) {
      return startFinalRound(state, questions);
    }

    const nextQuestionId = pickAdaptiveQuestion(
      questions,
      state.mastery,
      state.recentQuestionIds,
      now,
      state.currentQuestionId,
    );
    return {
      ...state,
      phase: "adaptive",
      currentQuestionId: nextQuestionId,
      recentQuestionIds: pushRecentQuestion(state.recentQuestionIds, nextQuestionId),
      lastFeedback: null,
    };
  }

  if (state.phase === "adaptive") {
    if (enterFinalRound) {
      return startFinalRound(state, questions);
    }

    const nextQuestionId = pickAdaptiveQuestion(
      questions,
      state.mastery,
      state.recentQuestionIds,
      now,
      state.currentQuestionId,
    );
    return {
      ...state,
      currentQuestionId: nextQuestionId,
      recentQuestionIds: pushRecentQuestion(state.recentQuestionIds, nextQuestionId),
      lastFeedback: null,
    };
  }

  if (state.finalQueue.length === 0) {
    return {
      ...state,
      completedAt: now,
      lastFeedback: null,
    };
  }

  const [nextQuestionId, ...remainingQueue] = state.finalQueue;
  return {
    ...state,
    currentQuestionId: nextQuestionId,
    finalQueue: remainingQueue,
    recentQuestionIds: pushRecentQuestion(state.recentQuestionIds, nextQuestionId),
    lastFeedback: null,
  };
}

function startFinalRound(
  state: QuizSessionSnapshot,
  questions: QuestionRecord[],
): QuizSessionSnapshot {
  const queue = createShuffledQuestionOrder(questions.map((question) => question.id));
  const [currentQuestionId, ...finalQueue] = queue;

  return {
    ...state,
    phase: "final",
    currentQuestionId,
    finalQueue,
    recentQuestionIds: [currentQuestionId],
    lastFeedback: null,
  };
}

function createFreshSessionSnapshot(
  questions: QuestionRecord[],
): QuizSessionSnapshot {
  const flashOrder = createShuffledQuestionOrder(questions.map((question) => question.id));
  const [currentQuestionId, ...flashQueue] = flashOrder;

  return {
    version: SESSION_VERSION,
    startedAt: Date.now(),
    phase: "flash",
    currentQuestionId,
    flashQueue,
    finalQueue: [],
    recentQuestionIds: [currentQuestionId],
    mastery: createInitialMastery(questions),
    attempts: [],
    lastFeedback: null,
    completedAt: null,
  };
}

function createServerSafeSessionSnapshot(
  questions: QuestionRecord[],
): QuizSessionSnapshot {
  const [currentQuestionId, ...flashQueue] = questions.map((question) => question.id);

  return {
    version: SESSION_VERSION,
    startedAt: 0,
    phase: "flash",
    currentQuestionId,
    flashQueue,
    finalQueue: [],
    recentQuestionIds: currentQuestionId ? [currentQuestionId] : [],
    mastery: createInitialMastery(questions),
    attempts: [],
    lastFeedback: null,
    completedAt: null,
  };
}

function isValidSessionSnapshot(
  snapshot: QuizSessionSnapshot,
  questions: QuestionRecord[],
): boolean {
  const validIds = new Set(questions.map((question) => question.id));

  if (!validIds.has(snapshot.currentQuestionId)) {
    return false;
  }

  return Object.keys(snapshot.mastery).every((id) => validIds.has(Number(id)));
}

function pushRecentQuestion(recentQuestionIds: number[], questionId: number): number[] {
  const nextRecent = [...recentQuestionIds.filter((value) => value !== questionId), questionId];
  return nextRecent.slice(-6);
}

function buildQuizReport(
  session: QuizSessionSnapshot,
  questions: QuestionRecord[],
): QuizReport {
  return {
    completedAt: session.completedAt ?? Date.now(),
    durationMs: (session.completedAt ?? Date.now()) - session.startedAt,
    attempts: session.attempts.length,
    correctRate: getCorrectRate(session.attempts),
    masteryRate: getMasteryRate(session.mastery),
    phaseReached: session.phase,
    mastery: session.mastery,
    questionIds: questions.map((question) => question.id),
  };
}
