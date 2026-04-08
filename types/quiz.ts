export const ANSWER_LETTERS = ["A", "B", "C", "D"] as const;

export type AnswerLetter = (typeof ANSWER_LETTERS)[number];

export type QuizPhase = "flash" | "adaptive" | "final";

export interface VisualAsset {
  id: string;
  label: string;
  path: string;
}

export interface QuestionImages {
  originalScan: string | null;
  diagram: string | null;
  support: VisualAsset[];
  choiceImages: Partial<Record<AnswerLetter, string>>;
}

export interface QuestionRecord {
  id: number;
  prompt: string;
  choices: Record<AnswerLetter, string>;
  correctAnswers: AnswerLetter[];
  isMultiSelect: boolean;
  sharedWith: number[];
  sourceFolder: string;
  hasVisualAid: boolean;
  images: QuestionImages;
}

export interface QuestionMastery {
  easeFactor: number;
  interval: number;
  dueAt: number;
  repetitions: number;
  attempts: number;
  correctAttempts: number;
  incorrectAttempts: number;
  streak: number;
  seenInFlash: boolean;
  finalBossCleared: boolean;
  masteryLevel: number;
  lastAskedAt: number | null;
}

export type MasteryMap = Record<number, QuestionMastery>;

export interface AttemptRecord {
  questionId: number;
  selectedAnswers: AnswerLetter[];
  correctAnswers: AnswerLetter[];
  wasCorrect: boolean;
  quality: number;
  phase: QuizPhase;
  answeredAt: number;
}

export interface FeedbackState {
  questionId: number;
  selectedAnswers: AnswerLetter[];
  correctAnswers: AnswerLetter[];
  wasCorrect: boolean;
  phase: QuizPhase;
  quality: number;
}

export interface QuizSessionSnapshot {
  version: number;
  startedAt: number;
  phase: QuizPhase;
  currentQuestionId: number;
  flashQueue: number[];
  finalQueue: number[];
  recentQuestionIds: number[];
  mastery: MasteryMap;
  attempts: AttemptRecord[];
  lastFeedback: FeedbackState | null;
  completedAt: number | null;
}

export interface QuizReport {
  completedAt: number;
  durationMs: number;
  attempts: number;
  correctRate: number;
  masteryRate: number;
  phaseReached: QuizPhase;
  mastery: MasteryMap;
  questionIds: number[];
}

export interface AnswerEvaluation {
  selectedAnswers: AnswerLetter[];
  correctAnswers: AnswerLetter[];
  wasCorrect: boolean;
  quality: number;
}
