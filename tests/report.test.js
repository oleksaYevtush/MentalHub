import { expect, test, vi } from "vitest";
import { createReport } from "../src/account/report";

const { from, readHistory } = vi.hoisted(() => ({ from: vi.fn(), readHistory: vi.fn() }));
vi.mock("../src/account/client", () => ({ client: { from } }));
vi.mock("../src/store/useMoodStore", async importOriginal => ({ ...await importOriginal(), readHistory }));
vi.mock("../src/store/useTestStore", () => ({ default: { getState: () => ({}) } }));
vi.mock("pdfmake/build/vfs_fonts", () => ({ default: {} }));
vi.mock("pdfmake/build/pdfmake", () => ({
  default: { addVirtualFileSystem() {}, createPdf: doc => ({ getBlob: () => doc.content }) },
}));

const user = { id: "reader", email: "reader@example.org" };
function query(range) {
  return { select() { return this; }, order() { return this; },
    eq(key, id) {
      expect([key, id]).toEqual(["user_id", user.id]);
      return this;
    }, range };
}

test("exports every page of the personal archive without reading shared browser data or site totals", async () => {
  const rows = Array.from({ length: 501 }, (_, i) => ({
    kind: "stress", value: i === 500 ? 40 : 0, recorded_at: "2026-12-01",
  }));
  from.mockImplementation(table => {
    expect(["personal_records", "activity_events", "personal_sync"]).toContain(table);
    const data = table === "personal_records" ? rows : [];
    return query((start, end) => ({ count: data.length, data: data.slice(start, end + 1) }));
  });
  const content = await createReport(user, false, "uk", key => key);
  const results = content.filter(item => item.text.endsWith("/40"));
  expect(results).toHaveLength(501);
  expect(results.at(-1).text).toContain("40/40");
  expect(readHistory).not.toHaveBeenCalled();
});

test("an error on a later page prevents a partial PDF", async () => {
  const error = new Error("Offline");
  from.mockImplementation(table => query(start => {
    if (table !== "personal_records") return { data: [] };
    return start ? { error } : { data: [{}], count: 2 };
  }));
  await expect(createReport(user, false, "uk", key => key)).rejects.toBe(error);
});

test("includes the account calendar, journal and garden without opting into guest data", async () => {
  const payload = {
    "mentalhub-calendar:2024-02-29": JSON.stringify({ mood: "calm", note: "Leap day" }),
    "mood-storage": "journal",
  };
  readHistory.mockReturnValueOnce({ entries: [{
    date: "2024-02-29", mood: 4, rawNote: "Walk", tagKeys: [], emotion: "joy",
    plant: { species: "sunflower", slot: 1, created: "2024-02-29" },
  }] });
  from.mockImplementation(table => query(() => ({ data: table === "personal_sync" ? [{ payload }] : [] })));
  const content = JSON.stringify(await createReport(user, false, "en", key => key));
  expect(readHistory).toHaveBeenCalledWith("journal");
  for (const value of ["Leap day", "February 29, 2024", "calendar.calm", "Walk", "Sunflower"])
    expect(content).toContain(value);
});
