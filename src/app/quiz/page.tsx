import type { Metadata } from "next";
import { QuizHub } from "@/components/quiz/quiz-hub";

export const metadata: Metadata = {
  title: "Quiz & Trivia",
  description: "Islamic learning quizzes with an explanation and a source for every answer. Private, non-competitive scores.",
};

export default function QuizPage() {
  return <QuizHub />;
}
