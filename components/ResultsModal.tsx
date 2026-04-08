"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { FeedbackState } from "@/types/quiz";

interface ResultsModalProps {
  feedback: FeedbackState | null;
  onContinue: () => void;
}

function formatAnswers(answers: string[]): string {
  return answers.join(", ");
}

export function ResultsModal({ feedback, onContinue }: ResultsModalProps) {
  return (
    <AnimatePresence>
      {feedback ? (
        <motion.div
          animate={{ opacity: 1 }}
          className="feedback-backdrop"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
        >
          <motion.div
            animate={{ y: 0, opacity: 1 }}
            className="feedback-modal panel"
            exit={{ y: 12, opacity: 0 }}
            initial={{ y: 12, opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <span className="eyebrow">Answer Review</span>
            <h3>{feedback.wasCorrect ? "Locked in." : "Needs another pass."}</h3>
            <p>
              Correct answer{feedback.correctAnswers.length > 1 ? "s" : ""}:{" "}
              <strong>{formatAnswers(feedback.correctAnswers)}</strong>
            </p>
            <p>
              Your answer{feedback.selectedAnswers.length > 1 ? "s" : ""}:{" "}
              <strong>
                {feedback.selectedAnswers.length > 0
                  ? formatAnswers(feedback.selectedAnswers)
                  : "None selected"}
              </strong>
            </p>
            <button className="button button-primary" onClick={onContinue} type="button">
              Continue
            </button>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
