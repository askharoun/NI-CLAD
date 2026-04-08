import rawQuestions from "@/data/questions.json";
import type { QuestionRecord } from "@/types/quiz";

const questionBank = rawQuestions as QuestionRecord[];

export function getQuestionBank(): QuestionRecord[] {
  return questionBank;
}

export function getQuestionCount(): number {
  return questionBank.length;
}

export function getQuestionById(id: number): QuestionRecord | undefined {
  return questionBank.find((question) => question.id === id);
}
