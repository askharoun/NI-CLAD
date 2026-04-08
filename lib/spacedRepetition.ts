import {
  ANSWER_LETTERS,
  type AnswerEvaluation,
  type AnswerLetter,
  type AttemptRecord,
  type MasteryMap,
  type QuestionMastery,
  type QuestionRecord,
  type QuizPhase,
} from "@/types/quiz";

const DEFAULT_EASE_FACTOR = 2.5;
const INTERVAL_UNIT_MS = 90_000;
const FINAL_ROUND_THRESHOLD_MS = 45 * 60 * 1000;
const MASTERED_THRESHOLD = 0.86;

export function evaluateAnswer(
  selectedAnswers: AnswerLetter[],
  correctAnswers: AnswerLetter[],
): AnswerEvaluation {
  const selected = [...selectedAnswers].sort();
  const correct = [...correctAnswers].sort();
  const selectedKey = selected.join(",");
  const correctKey = correct.join(",");
  const overlap = selected.filter((answer) => correct.includes(answer)).length;

  if (selectedKey === correctKey) {
    return {
      selectedAnswers: selected,
      correctAnswers: correct,
      wasCorrect: true,
      quality: 5,
    };
  }

  const quality = overlap > 0 ? 3 : 2;

  return {
    selectedAnswers: selected,
    correctAnswers: correct,
    wasCorrect: false,
    quality,
  };
}

export function createInitialMastery(
  questions: QuestionRecord[],
): MasteryMap {
  return Object.fromEntries(
    questions.map((question) => [question.id, createBlankMastery()]),
  );
}

export function createBlankMastery(): QuestionMastery {
  return {
    easeFactor: DEFAULT_EASE_FACTOR,
    interval: 0,
    dueAt: 0,
    repetitions: 0,
    attempts: 0,
    correctAttempts: 0,
    incorrectAttempts: 0,
    streak: 0,
    seenInFlash: false,
    finalBossCleared: false,
    masteryLevel: 0,
    lastAskedAt: null,
  };
}

export function applyAttemptToMastery(
  current: QuestionMastery,
  evaluation: AnswerEvaluation,
  now: number,
  options?: {
    markSeenInFlash?: boolean;
    markFinalBossCleared?: boolean;
    visualWeight?: boolean;
  },
): QuestionMastery {
  const previous = current ?? createBlankMastery();
  const quality = evaluation.quality;
  const nextEaseFactor = Math.max(
    1.3,
    previous.easeFactor +
      (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)),
  );

  let repetitions = previous.repetitions;
  let interval = previous.interval;

  if (quality < 3) {
    repetitions = 0;
    interval = 1;
  } else if (repetitions === 0) {
    repetitions = 1;
    interval = 1;
  } else if (repetitions === 1) {
    repetitions = 2;
    interval = 6;
  } else {
    repetitions += 1;
    interval = Math.max(1, Math.round(previous.interval * nextEaseFactor));
  }

  const visualBoost = options?.visualWeight ? 0.15 : 0;
  const dueAt = now + Math.max(1, interval) * INTERVAL_UNIT_MS * (1 - visualBoost);

  const attempts = previous.attempts + 1;
  const correctAttempts = previous.correctAttempts + (evaluation.wasCorrect ? 1 : 0);
  const incorrectAttempts =
    previous.incorrectAttempts + (evaluation.wasCorrect ? 0 : 1);
  const streak = evaluation.wasCorrect
    ? Math.max(1, previous.streak + 1)
    : Math.min(-1, previous.streak - 1);

  return {
    ...previous,
    easeFactor: nextEaseFactor,
    interval,
    dueAt,
    repetitions,
    attempts,
    correctAttempts,
    incorrectAttempts,
    streak,
    seenInFlash: previous.seenInFlash || Boolean(options?.markSeenInFlash),
    finalBossCleared:
      previous.finalBossCleared || Boolean(options?.markFinalBossCleared),
    masteryLevel: computeMasteryLevel({
      ...previous,
      attempts,
      correctAttempts,
      repetitions,
      streak,
    }),
    lastAskedAt: now,
  };
}

export function buildAttemptRecord(
  questionId: number,
  evaluation: AnswerEvaluation,
  phase: QuizPhase,
  answeredAt: number,
): AttemptRecord {
  return {
    questionId,
    selectedAnswers: evaluation.selectedAnswers,
    correctAnswers: evaluation.correctAnswers,
    wasCorrect: evaluation.wasCorrect,
    quality: evaluation.quality,
    phase,
    answeredAt,
  };
}

export function pickAdaptiveQuestion(
  questions: QuestionRecord[],
  masteryMap: MasteryMap,
  recentQuestionIds: number[],
  now: number,
  currentQuestionId?: number,
): number {
  const scoredQuestions = questions.map((question) => {
    const mastery = masteryMap[question.id] ?? createBlankMastery();
    const recencyPenalty = recentQuestionIds.includes(question.id) ? 0.3 : 0;
    const currentPenalty = currentQuestionId === question.id ? 0.5 : 0;
    const dueBonus =
      mastery.dueAt === 0
        ? 0.15
        : mastery.dueAt <= now
          ? 0.4
          : Math.max(0, 0.2 - (mastery.dueAt - now) / (8 * INTERVAL_UNIT_MS));
    const weakness = 1 - mastery.masteryLevel;
    const errorPressure = Math.min(0.6, mastery.incorrectAttempts * 0.18);
    const visualPressure = question.hasVisualAid ? 0.12 : 0;
    const unseenFlashPressure = mastery.seenInFlash ? 0 : 0.4;
    const jitter = Math.random() * 0.08;

    return {
      id: question.id,
      score:
        weakness +
        dueBonus +
        errorPressure +
        visualPressure +
        unseenFlashPressure +
        jitter -
        recencyPenalty -
        currentPenalty,
    };
  });

  scoredQuestions.sort((left, right) => right.score - left.score);
  return scoredQuestions[0]?.id ?? questions[0].id;
}

export function createShuffledQuestionOrder(questionIds: number[]): number[] {
  const copy = [...questionIds];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

export function reinsertQuestionTwoCardsLater(
  queue: number[],
  questionId: number,
): number[] {
  const nextQueue = [...queue];
  const insertAt = Math.min(2, nextQueue.length);
  nextQueue.splice(insertAt, 0, questionId);
  return nextQueue;
}

export function shouldEnterFinalRound(
  startedAt: number,
  now: number,
  masteryMap: MasteryMap,
): boolean {
  if (now - startedAt >= FINAL_ROUND_THRESHOLD_MS) {
    return true;
  }

  const masteryValues = Object.values(masteryMap);
  if (masteryValues.length === 0) {
    return false;
  }

  const seenAll = masteryValues.every((entry) => entry.seenInFlash);
  const masteredAll = masteryValues.every(
    (entry) => entry.masteryLevel >= MASTERED_THRESHOLD,
  );

  return seenAll && masteredAll;
}

export function getMasteryRate(masteryMap: MasteryMap): number {
  const entries = Object.values(masteryMap);
  if (entries.length === 0) {
    return 0;
  }

  const total = entries.reduce((sum, entry) => sum + entry.masteryLevel, 0);
  return total / entries.length;
}

export function getCorrectRate(attempts: AttemptRecord[]): number {
  if (attempts.length === 0) {
    return 0;
  }

  const correctCount = attempts.filter((attempt) => attempt.wasCorrect).length;
  return correctCount / attempts.length;
}

export function getMasteryBucket(level: number): "cold" | "warming" | "hot" {
  if (level < 0.35) {
    return "cold";
  }

  if (level < 0.75) {
    return "warming";
  }

  return "hot";
}

export function getPhaseLabel(phase: QuizPhase): string {
  if (phase === "flash") {
    return "Flash Exposure";
  }

  if (phase === "adaptive") {
    return "Adaptive Drill";
  }

  return "Final Boss";
}

export function getChoiceFallbackText(
  answer: AnswerLetter,
  choiceText: string,
): string {
  return choiceText.trim() || `Option ${answer}`;
}

export function normalizeSelection(
  selectedAnswers: AnswerLetter[],
): AnswerLetter[] {
  const uniqueAnswers = new Set<AnswerLetter>();
  selectedAnswers.forEach((answer) => {
    if (ANSWER_LETTERS.includes(answer)) {
      uniqueAnswers.add(answer);
    }
  });

  return [...uniqueAnswers].sort();
}

function computeMasteryLevel(entry: Pick<
  QuestionMastery,
  "attempts" | "correctAttempts" | "repetitions" | "streak"
>): number {
  if (entry.attempts === 0) {
    return 0;
  }

  const accuracy = entry.correctAttempts / entry.attempts;
  const repetitionBonus = Math.min(entry.repetitions / 4, 1);
  const streakBonus = Math.min(Math.max(entry.streak, 0) / 3, 1);

  return Math.min(
    1,
    accuracy * 0.55 + repetitionBonus * 0.25 + streakBonus * 0.2,
  );
}
