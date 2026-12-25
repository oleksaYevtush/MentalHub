import { expect, test } from "vitest";
import {
  day,
  stage,
  plantAll,
  plantAt,
  plots,
  seed,
  sample,
  mapping,
  species,
  resolveWeather,
} from "../src/garden/model";
import { labels } from "../src/garden/labels";
import { suggest, uncertain } from "../src/garden/similarity";

test("every emotion has a species and unknown feelings use a sprout", () => {
  expect(new Set(Object.values(mapping))).toEqual(new Set(species));
  expect(mapping.neutral).toBe("sprout");
  for (const lang of ["uk", "en", "pl", "de"]) {
    expect(labels(lang)("flowers").split(",")).toHaveLength(12);
    expect(labels(lang)("feel").split(",")).toHaveLength(13);
  }
});
test("growth is based on elapsed time and does not decay", () => {
  const date = new Date(0).toISOString();
  expect([-1, 0, 1, 3, 7, 900].map((n) => stage(date, n * day))).toEqual([0, 0, 1, 2, 3, 3]);
  expect(resolveWeather("auto", 19)).toBe("night");
  expect(resolveWeather("auto", 7)).toBe("day");
  expect(resolveWeather("rain", 23)).toBe("rain");
});
test("100 stable slots survive retries, replacement and gap reuse", () => {
  const rows = plantAll(
    Array.from({ length: 100 }, (_, id) => ({ id: String(id), date: "2026-01-01" })),
  );
  expect(plantAll(rows)).toEqual(rows);
  expect(new Set(rows.map((r) => r.plant.slot)).size).toBe(100);
  expect(plantAt(rows, "1", "rose", "later")).toMatchObject({
    slot: 1,
    created: "2026-01-01",
    species: "rose",
  });
  expect(plantAt(rows.slice(1), "extra", "rose", "now").slot).toBe(0);
  expect(seed("first")).toEqual(seed("first"));
  for (const [i, [x, y]] of plots.entries())
    for (const [xx, yy] of plots.slice(i + 1))
      expect(Math.hypot(x - xx, y - yy)).toBeGreaterThan(100);
});
test("demo factories never share mutations", () => {
  const make = () => sample(labels("en")("notes").split(","), Date.now());
  const a = make();
  a[0].rawNote = "changed";
  expect(make()[0].rawNote).not.toBe("changed");
});
test("cosine ranking declines ambiguous, short and negated input", () => {
  expect(
    suggest(
      [1, 0],
      [
        [1, 0],
        [0, 1],
      ],
    ),
  ).toEqual(["joy"]);
  expect(
    suggest(
      [1, 0],
      [
        [0.91, 0],
        [0.91, 0],
      ],
    ),
  ).toEqual([]);
  for (const text of ["ok", "Я не сумую", "I am not sad", "Ich bin nicht froh", "Nie mam siły"])
    expect(uncertain(text)).toBe(true);
});
