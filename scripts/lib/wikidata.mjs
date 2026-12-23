// Small helpers for reading Wikidata and Wikipedia politely: within their limits, retried, and cached on disk so an
// interrupted run carries on where it stopped. The cache lives in .cache/, which git ignores.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const CACHE = new URL("../../.cache/", import.meta.url);
const UA = { "User-Agent": "lifespan-research/1.0" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function readCache(name, fallback) {
  const f = new URL(name, CACHE);
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : fallback;
}
export function writeCache(name, value) {
  mkdirSync(CACHE, { recursive: true });
  writeFileSync(new URL(name, CACHE), JSON.stringify(value));
}

async function post(url, body, accept) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { ...UA, Accept: accept, "Content-Type": "application/x-www-form-urlencoded" },
        body,
        signal: AbortSignal.timeout(70000),
      });
      if (!res.ok) throw Object.assign(new Error(`${res.status} ${(await res.text()).slice(0, 200)}`), { wait: Number(res.headers.get("retry-after")) * 1000 });
      return await res.json();
    } catch (e) {
      if (attempt >= 6) throw e;
      await sleep(Math.max(e.wait || 0, 4000 * attempt));
    }
  }
}

/** Runs a query and returns plain rows, with entity URLs cut down to their ids. */
export async function sparql(query) {
  const json = await post("https://query.wikidata.org/sparql", "format=json&query=" + encodeURIComponent(query), "application/sparql-results+json");
  return json.results.bindings.map((b) =>
    Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value.replace("http://www.wikidata.org/entity/", "")])),
  );
}

// Wikipedia allows 10 requests a minute from a client that doesn't give a contact address.
// https://www.mediawiki.org/wiki/Wikimedia_APIs/Rate_limits
const WIKIPEDIA_GAP = 6200;
let nextFree = 0;
export async function wikipedia(params) {
  const wait = nextFree - Date.now();
  nextFree = Math.max(nextFree, Date.now()) + WIKIPEDIA_GAP;
  if (wait > 0) await sleep(wait);
  return post("https://en.wikipedia.org/w/api.php", new URLSearchParams({ format: "json", formatversion: "2", maxlag: "5", ...params }), "application/json");
}

/** Looks up `ids` in batches, a few batches at once, skipping any already in the cache file. Returns the whole cache. */
export async function cachedBatches(name, ids, size, lanes, fetchBatch) {
  const cache = readCache(name, {});
  const todo = ids.filter((id) => !(id in cache));
  const batches = Array.from({ length: Math.ceil(todo.length / size) }, (_, i) => todo.slice(i * size, (i + 1) * size));
  let done = 0;
  const lane = async () => {
    for (let batch; (batch = batches.shift()); ) {
      const found = await fetchBatch(batch);
      for (const id of batch) cache[id] = found[id] ?? null;
      writeCache(name, cache);
      done += batch.length;
      if (done % (size * 5) < size || !batches.length) console.log(`${name}: ${done}/${todo.length}`);
      await sleep(250);
    }
  };
  await Promise.all(Array.from({ length: lanes }, lane));
  return cache;
}
