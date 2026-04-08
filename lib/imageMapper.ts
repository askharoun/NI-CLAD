import type { AnswerLetter, QuestionRecord, VisualAsset } from "@/types/quiz";

export function getPrimaryVisual(question: QuestionRecord): string | null {
  if (question.images.diagram) {
    return question.images.diagram;
  }

  if (question.hasVisualAid) {
    return question.images.originalScan;
  }

  return null;
}

export function getChoiceVisual(
  question: QuestionRecord,
  answer: AnswerLetter,
): string | null {
  return question.images.choiceImages[answer] ?? null;
}

export function getSupportVisuals(question: QuestionRecord): VisualAsset[] {
  return question.images.support;
}

export function hasOriginalScanOnly(question: QuestionRecord): boolean {
  return Boolean(question.images.originalScan) && !question.images.diagram;
}
