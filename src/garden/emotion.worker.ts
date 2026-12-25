import { cacheName, referenceCache } from "./cache";
import { env, pipeline } from "@huggingface/transformers";
import { suggest } from "./similarity";
import { labels } from "./labels";

env.allowLocalModels = false;
env.cacheKey = cacheName;
const load = () =>
  pipeline("feature-extraction", "Xenova/multilingual-e5-small", {
    device: "wasm",
    dtype: "q8",
    revision: "761b726dd34fb83930e26aab4e9ac3899aa1fa78",
    progress_callback: (info) => {
      if (info.status === "progress_total" || info.status === "progress")
        self.postMessage({
          progress: Math.floor(info.progress),
          file: info.status === "progress" ? info.file : "",
        });
    },
  });
let model: ReturnType<typeof load> | undefined;
const examples = new Map<string, number[][]>();
self.onmessage = async ({ data }: { data: { note: string; locale: string } }) => {
  try {
    const embed = await (model ??= load());
    self.postMessage({ progress: 100 });
    async function vector(text: string) {
      const result = await embed("query: " + text, { pooling: "mean", normalize: true });
      return Array.from(result.data, Number);
    }
    const l = labels(data.locale);
    const examplesText = l("notes")
      .split(",")
      .map((note, i) => l("feel").split(",")[i] + ". " + note);
    const key = JSON.stringify(examplesText);
    let refs = examples.get(data.locale) ?? (await referenceCache(key).catch(() => undefined));
    if (!refs) {
      refs = [];
      for (const note of examplesText) refs.push(await vector(note));
      await referenceCache(key, refs).catch(() => undefined);
      examples.set(data.locale, refs);
    }
    self.postMessage({ result: suggest(await vector(data.note), refs) });
  } catch {
    model = undefined;
    self.postMessage({ error: true });
  }
};
