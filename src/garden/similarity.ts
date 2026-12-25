import { emotions } from "./model";
export function suggest(text: number[], examples: number[][]) {
  const ranked = examples
    .map((vector, index) => ({
      score: vector.reduce((sum, x, i) => sum + x * text[i], 0),
      emotion: emotions[index],
    }))
    .sort((a, b) => b.score - a.score);
  const top = ranked[0]?.score;
  if (!(top >= 0.78) || top - ranked[1]?.score < 0.004) return [];
  return ranked
    .filter((r) => r.score >= top - 0.028)
    .slice(0, 3)
    .map((r) => r.emotion);
}
export function uncertain(text: string) {
  return (
    text.trim().length < 8 ||
    /(^|\s)(не|ні|not|never|no|nicht|kein\w*|nie|nigdy|\w+n['’]t)(?=\s|$)/iu.test(text)
  );
}
