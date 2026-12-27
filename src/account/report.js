import { calendarEntries } from "../store/calendar";
import { browserData, journalKey } from "../store/workspace";
import pdfMake from "pdfmake/build/pdfmake";
import fonts from "pdfmake/build/vfs_fonts";
import { labels as gardenLabels } from "../garden/labels";
import { emotions, species, stage } from "../garden/model";
import { readHistory } from "../store/useMoodStore";
import useTestStore from "../store/useTestStore";
import { client } from "./client";
import { labels } from "./labels";

pdfMake.addVirtualFileSystem(fonts);

async function pages(query) {
  const rows = [];
  for (;;) {
    const { data, error, count } = await query().range(rows.length, rows.length + 499);
    if (error) throw error;
    rows.push(...data);
    if (count == null ? data.length < 500 : rows.length >= count) return rows;
    if (!data.length) throw new Error("Incomplete export");
  }
}

export async function createReport(user, local, locale, t) {
  const guest = local ? browserData() : null;
  const { completion, answers } = useTestStore.getState();
  const [records, events, snapshots] = await Promise.all([
    pages(() => client.from("personal_records")
      .select("source_id,kind,value,note,tags,recorded_at", { count: "exact" }).eq("user_id", user.id)
      .order("recorded_at", { ascending: false }).order("kind").order("source_id")),
    pages(() => client.from("activity_events")
      .select("id,kind,recorded_at", { count: "exact" }).eq("user_id", user.id)
      .order("recorded_at", { ascending: false }).order("id")),
    pages(() => client.from("personal_sync").select("payload").eq("user_id", user.id)),
  ]);
  const text = labels[locale];
  const garden = gardenLabels(locale);
  const device = { uk: "Цей браузер", en: "This browser", de: "Dieser Browser", pl: "Ta przeglądarka" }[locale];
  const now = new Date();
  const format = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  const date = value => format.format(new Date(value));
  /** @type {object[]} */
  const content = [
    { text: "MentalHub", fontSize: 24, bold: true, color: "#254b87" },
    { text: [text.title, user.email, date(now)].join("   /   "), margin: [0, 6, 0, 12] },
  ];
  function section(name, rows) {
    content.push({ text: name + "   ·   " + rows.length, fontSize: 14, bold: true,
      color: "#19665d", margin: [0, 16, 0, 6], headlineLevel: 1 });
    content.push(...rows);
  }
  function line(...parts) {
    return { text: parts.filter(Boolean).join("   ·   "), bold: true, margin: [0, 7, 0, 2] };
  }
  function journal(time, mood, tags, note, extra = "") {
    return { stack: [
      line(date(time), t("tracker.moodLabels." + mood), mood + "/5", extra),
      { text: tags.map(key => t("tracker.tags." + key)).join(" · "), color: "#536481" },
      { text: note || "", margin: [0, 2, 0, 4] },
    ] };
  }
  const tests = records.filter(row => row.kind === "stress");
  section(t("navbar.stressTest"), tests.map(row => line(date(row.recorded_at), row.value + "/40")));
  section(text.archive + " / " + text.journal, records.filter(row => row.kind === "mood")
    .map(row => journal(row.recorded_at, row.value, row.tags, row.note)));
  if (local && completion && !tests.some(row => row.source_id === completion.source_id)) {
    section(device + " / " + t("navbar.stressTest"), [
      line(date(completion.recorded_at), answers.reduce((sum, value) => sum + value, 0) + "/40"),
    ]);
  }
  for (const [source, payload] of [
    [text.title, snapshots[0]?.payload],
    [device, guest],
  ]) {
    if (!payload) continue;
    const history = readHistory(payload[journalKey] ?? null);
    if (history.damaged) throw new Error("Unreadable history");
    section(source + " / " + t("calendar.title"), calendarEntries(payload).map(day => ({
      stack: [
        line(day.date.toLocaleDateString(locale, { dateStyle: "long" }), t("calendar." + day.mood)),
        { text: day.note },
      ],
    })));
    const feeling = entry => garden("feel").split(",")[emotions.indexOf(entry.emotion)];
    section(source + " / " + text.journal, history.entries.map(entry =>
      journal(entry.date, entry.mood, entry.tagKeys, entry.rawNote, feeling(entry))));
    section(source + " / " + garden("title"), history.entries.filter(entry => entry.plant)
      .map(entry => {
        const { created, species: flower, slot } = entry.plant;
        return { stack: [
          line("#" + (slot + 1), garden("flowers").split(",")[species.indexOf(flower)],
            garden("stages").split(",")[stage(created, now.getTime())], date(created)),
          { text: [feeling(entry), entry.rawNote].filter(Boolean).join(" · ") },
        ] };
      }));
  }
  section(text.activity, events.map(event => line(date(event.recorded_at), text[event.kind])));
  return pdfMake.createPdf({
    pageSize: "A4", pageMargins: [44, 42, 44, 52], content,
    defaultStyle: { fontSize: 11, lineHeight: 1.25, color: "#202d46" },
    pageBreakBefore: (node, container) => node.headlineLevel === 1 &&
      !container.getFollowingNodesOnPage().length && container.getNodesOnNextPage().length > 0,
    footer: (page, total) => ({ text: "MentalHub     /     " + page + " – " + total,
      alignment: "right", margin: [0, 12, 44, 0], fontSize: 9, color: "#536481" }),
  }).getBlob();
}
