import { ResultsView } from "@/components/ResultsView";
import { getQuestionBank } from "@/lib/questionParser";

export default function ResultsPage() {
  const questions = getQuestionBank();
  return <ResultsView questions={questions} />;
}
