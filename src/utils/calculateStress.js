import { questions } from "../data/questions";

export function calculateStressLevel(answers) {
  if (!Array.isArray(answers) || answers.length !== questions.length) return null;

  let total = 0;
  for (const value of answers) {
    if (!Number.isInteger(value) || value < 0 || value > 4) return null;
    total += value;
  }

  const percent = (total / (answers.length * 4)) * 100;
  const level = percent < 33 ? "low" : percent < 66 ? "medium" : "high";
  return {
    level,
    labelKey: `test.stressLevels.${level}.label`,
    adviceKey: `test.stressLevels.${level}.advice`,
  };
}
