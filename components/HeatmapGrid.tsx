import { getMasteryBucket } from "@/lib/spacedRepetition";
import type { MasteryMap, QuestionRecord } from "@/types/quiz";

interface HeatmapGridProps {
  questions: QuestionRecord[];
  mastery: MasteryMap;
  currentQuestionId?: number;
}

export function HeatmapGrid({
  questions,
  mastery,
  currentQuestionId,
}: HeatmapGridProps) {
  return (
    <div className="heatmap-grid" aria-label="Question mastery heatmap">
      {questions.map((question) => {
        const masteryLevel = mastery[question.id]?.masteryLevel ?? 0;
        const bucket = getMasteryBucket(masteryLevel);
        const isCurrent = currentQuestionId === question.id;

        return (
          <div
            className={`heatmap-cell heatmap-${bucket}${isCurrent ? " is-current" : ""}`}
            key={question.id}
            title={`Question ${question.id}: ${Math.round(masteryLevel * 100)}%`}
          >
            <span>{question.id}</span>
          </div>
        );
      })}
    </div>
  );
}
