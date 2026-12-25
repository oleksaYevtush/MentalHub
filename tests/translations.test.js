import { expect, test } from "vitest";
import { translations } from "../src/data/translations";

function keys(data, prefix = "") {
  return Object.entries(data).flatMap(([key, value]) => {
    const path = prefix + key;
    return typeof value === "string" ? [path] : keys(value, path + ".");
  }).sort();
}

test.each(["uk", "en", "de", "pl"])("language coverage %s", locale => {
  const paths = keys(translations[locale]);
  expect(paths).toEqual(keys(translations.uk));
  for (let id = 1; id <= 10; id++) expect(paths).toContain(`test.questions.q${id}`);
  for (let id = 1; id <= 5; id++) expect(paths).toContain(`tracker.moodLabels.${id}`);
});
