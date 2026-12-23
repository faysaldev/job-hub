import { AppError } from "../../lib/errors";
import type { ScreeningQuestion } from "../Jobs/job.model";

export type ScreeningAnswerInput = { question_id: string; answer: string | number };
type Answer = { questionId: string; question: string; type: ScreeningQuestion["type"]; answer: string | number; passed?: boolean };

/** undefined: the question has no must-have rule. */
const meetsRule = ({ knockout }: ScreeningQuestion, answer: string | number) => {
  if (knockout?.accept?.length) return knockout.accept.includes(String(answer));
  if (knockout && (knockout.min != null || knockout.max != null))
    return Number(answer) >= (knockout.min ?? -Infinity) && Number(answer) <= (knockout.max ?? Infinity);
  return undefined;
};
const read = (question: ScreeningQuestion, raw: string | number): { answer: string | number } | { problem: string } => {
  if (question.type === "number") {
    const answer = typeof raw === "string" ? Number(raw.trim()) : raw;
    return Number.isFinite(answer) && answer >= 0 ? { answer } : { problem: "Enter a number of 0 or more" };
  }
  const answer = String(raw);
  if (question.type === "yes_no") return ["yes", "no"].includes(answer) ? { answer } : { problem: "Answer yes or no" };
  if (question.type === "choice") return question.options.includes(answer) ? { answer } : { problem: "Choose one of the options" };
  return { answer };
};

/** Check answers against the job's current questions. The wording is copied into each answer, so later edits
 * to the job never change what a candidate was asked. A failed must-have only flags the application: the
 * employer decides, and the candidate is told neither the rule nor the result. */
export const evaluateScreening = (questions: ScreeningQuestion[] = [], given: ScreeningAnswerInput[] = []) => {
  const problems: Array<{ field: string; message: string }> = [];
  const answers: Answer[] = [];
  for (const question of questions) {
    const questionId = String(question._id);
    const field = `screening_answers.${questionId}`;
    const raw = given.find((row) => row.question_id === questionId)?.answer;
    if (raw === undefined || String(raw).trim() === "") {
      if (question.required) problems.push({ field, message: `Answer required: ${question.question}` });
      continue;
    }
    const result = read(question, typeof raw === "string" ? raw.trim() : raw);
    if ("problem" in result) { problems.push({ field, message: `${result.problem}: ${question.question}` }); continue; }
    const passed = meetsRule(question, result.answer);
    answers.push({ questionId, question: question.question, type: question.type, answer: result.answer,
      ...(passed === undefined ? {} : { passed }) });
  }
  if (problems.length) throw new AppError("Answer the employer's questions to apply", 422, true, problems);
  return { screeningAnswers: answers, screeningFlagged: answers.some((row) => row.passed === false) };
};
