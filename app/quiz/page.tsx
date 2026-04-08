import { QuizExperience } from "@/components/QuizExperience";
import { getQuestionBank } from "@/lib/questionParser";

export default function QuizPage() {
  const questions = getQuestionBank();
  return <QuizExperience questions={questions} />;
}
