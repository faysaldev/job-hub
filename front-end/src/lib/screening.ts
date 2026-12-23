export type QuestionType = "yes_no" | "number" | "choice" | "text";
export interface ScreeningQuestion {
  _id?: string;
  question: string;
  type: QuestionType;
  required: boolean;
  options: string[];
  /** Must-have rule; only the hiring team receives it. */
  knockout?: { accept?: string[]; min?: number; max?: number };
}
export interface ScreeningAnswer { questionId: string; question: string; type: QuestionType; answer: string | number; passed?: boolean }

export const QUESTION_TYPES: Record<QuestionType, string> = {
  yes_no: "Yes or no", number: "Number", choice: "Multiple choice", text: "Short answer",
};
export const newQuestion = (): ScreeningQuestion => ({ question: "", type: "yes_no", required: true, options: [] });

/** Drop unfinished rows and rules that no longer fit the question, then trim. */
export const cleanQuestions = (questions: ScreeningQuestion[] = []): ScreeningQuestion[] =>
  questions.filter((row) => row.question.trim()).map(({ _id, question, type, required, options, knockout }) => {
    const choices = type === "choice" ? options.map((option) => option.trim()).filter(Boolean) : [];
    const accept = knockout?.accept?.filter((value) => type === "yes_no" || choices.includes(value));
    const rule = (type === "yes_no" || type === "choice") && accept?.length ? { accept } :
      type === "number" && (knockout?.min !== undefined || knockout?.max !== undefined) ? { min: knockout.min, max: knockout.max } : undefined;
    return { ...(_id ? { _id } : {}), question: question.trim(), type, required: required || !!rule, options: choices,
      ...(rule ? { knockout: rule } : {}) };
  });

/** The first thing to fix before publishing, or an empty string. */
export const questionProblem = (questions: ScreeningQuestion[] = []): string => {
  for (const [index, row] of questions.entries()) {
    const label = `Question ${index + 1}`;
    if (!row.question.trim()) return `${label}: write the question or remove it`;
    const options = row.options.map((option) => option.trim()).filter(Boolean);
    if (row.type === "choice" && options.length < 2) return `${label}: add at least two options`;
    if (row.type === "choice" && options.length > 10) return `${label}: use at most 10 options`;
    if (row.type === "choice" && new Set(options).size !== options.length) return `${label}: each option must be different`;
    if (row.type === "number" && row.knockout?.min !== undefined && row.knockout.max !== undefined && row.knockout.min > row.knockout.max)
      return `${label}: the minimum cannot be above the maximum`;
  }
  return "";
};
export const answerText = ({ type, answer }: Pick<ScreeningAnswer, "type" | "answer">) =>
  type === "yes_no" ? (answer === "yes" ? "Yes" : "No") : String(answer);
