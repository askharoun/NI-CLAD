import { getPrimaryVisual, getSupportVisuals } from "@/lib/imageMapper";
import type { QuestionRecord } from "@/types/quiz";

interface QuestionCardProps {
  question: QuestionRecord;
  phaseLabel: string;
}

export function QuestionCard({ question, phaseLabel }: QuestionCardProps) {
  const primaryVisual = getPrimaryVisual(question);
  const supportVisuals = getSupportVisuals(question);
  const hasBlankChoiceText = Object.values(question.choices).some(
    (choice) => choice.trim().length === 0,
  );
  const shouldShowOriginalScan =
    question.hasVisualAid &&
    question.images.originalScan &&
    question.images.originalScan !== primaryVisual;
  const shouldInlineOriginalScan = Boolean(
    shouldShowOriginalScan && hasBlankChoiceText,
  );

  return (
    <article className="question-card panel">
      <div className="question-header">
        <span className="eyebrow">Question {question.id}</span>
        <span className="question-phase">{phaseLabel}</span>
      </div>
      <h2>{question.prompt}</h2>

      {primaryVisual ? (
        <div className="question-visual">
          <img
            alt={`Visual reference for question ${question.id}`}
            loading="eager"
            src={primaryVisual}
          />
        </div>
      ) : null}

      {shouldInlineOriginalScan ? (
        <div className="question-visual question-scan-inline">
          <img
            alt={`Original exam scan for question ${question.id}`}
            loading="eager"
            src={question.images.originalScan!}
          />
        </div>
      ) : null}

      {supportVisuals.length > 0 ? (
        <div className="support-gallery">
          {supportVisuals.map((asset) => (
            <figure className="support-tile" key={asset.id}>
              <img alt={asset.label} src={asset.path} />
              <figcaption>{asset.label}</figcaption>
            </figure>
          ))}
        </div>
      ) : null}

      {shouldShowOriginalScan && !shouldInlineOriginalScan ? (
        <details className="scan-details">
          <summary>Open original exam scan</summary>
          <div className="question-visual scan-preview">
            <img
              alt={`Original exam scan for question ${question.id}`}
              loading="eager"
              src={question.images.originalScan!}
            />
          </div>
        </details>
      ) : null}
    </article>
  );
}
