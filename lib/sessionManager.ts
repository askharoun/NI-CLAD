import type { QuizReport, QuizSessionSnapshot } from "@/types/quiz";

export const SESSION_STORAGE_KEY = "ni-clad-session-v1";
export const REPORT_STORAGE_KEY = "ni-clad-report-v1";

function canUseStorage(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadSessionSnapshot(): QuizSessionSnapshot | null {
  if (!canUseStorage()) {
    return null;
  }

  const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as QuizSessionSnapshot;
  } catch {
    return null;
  }
}

export function saveSessionSnapshot(snapshot: QuizSessionSnapshot): void {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(snapshot));
}

export function clearSessionSnapshot(): void {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.removeItem(SESSION_STORAGE_KEY);
}

export function loadQuizReport(): QuizReport | null {
  if (!canUseStorage()) {
    return null;
  }

  const raw = window.localStorage.getItem(REPORT_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as QuizReport;
  } catch {
    return null;
  }
}

export function saveQuizReport(report: QuizReport): void {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(REPORT_STORAGE_KEY, JSON.stringify(report));
}

export function clearQuizReport(): void {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.removeItem(REPORT_STORAGE_KEY);
}
