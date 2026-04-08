import { getChoiceFallbackText } from "@/lib/spacedRepetition";
import type { AnswerLetter } from "@/types/quiz";

interface AnswerChoiceProps {
  answer: AnswerLetter;
  text: string;
  imagePath: string | null;
  isMultiSelect: boolean;
  isSelected: boolean;
  isDisabled: boolean;
  isCorrect: boolean;
  isIncorrect: boolean;
  onSelect: (answer: AnswerLetter) => void;
}

export function AnswerChoice({
  answer,
  text,
  imagePath,
  isMultiSelect,
  isSelected,
  isDisabled,
  isCorrect,
  isIncorrect,
  onSelect,
}: AnswerChoiceProps) {
  const stateClassName = isCorrect
    ? "is-correct"
    : isIncorrect
      ? "is-incorrect"
      : isSelected
        ? "is-selected"
        : "";

  return (
    <button
      className={`answer-choice ${stateClassName}`}
      disabled={isDisabled}
      onClick={() => onSelect(answer)}
      type="button"
    >
      <span className="answer-choice-badge">
        {answer}
        {isMultiSelect ? "[]" : ""}
      </span>
      <div className="answer-choice-body">
        <span>{getChoiceFallbackText(answer, text)}</span>
        {imagePath ? (
          <div className="choice-image-frame">
            <img alt={`Option ${answer}`} loading="eager" src={imagePath} />
          </div>
        ) : null}
      </div>
    </button>
  );
}
