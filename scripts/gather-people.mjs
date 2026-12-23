// Step 1 of 2: download what extend-people.mjs needs into .cache/. Changes nothing in the app.
// Run: node scripts/gather-people.mjs
//
// It adds to the list that has already shipped; it doesn't rebuild it. fetch-people.mjs did that once, but running it
// again could move dates or drop people who are on somebody's list.
import { readFileSync } from "node:fs";
import { cachedBatches, readCache, sparql, wikipedia, writeCache } from "./lib/wikidata.mjs";

const shipped = JSON.parse(readFileSync(new URL("../src/data/people.json", import.meta.url), "utf8"));

// Who to add, for search only: people from a country, with a Wikipedia article in at least this many languages.
// Great Britain goes furthest down because that's who the testers type; the others catch the likes of Buddy Holly.
const COUNTRIES = [
  // UK, UK of GB and Ireland, Great Britain, England, Scotland, Wales, and the kingdoms of England and Scotland
  { name: "british", ids: ["Q145", "Q174193", "Q161885", "Q21", "Q22", "Q25", "Q179876", "Q230791"], min: 15 },
  { name: "irish", ids: ["Q27", "Q31747"], min: 30 },
  { name: "english-speaking", ids: ["Q30", "Q16", "Q408", "Q664"], min: 60 },
];
const HEARTS = "Q202093";

async function idsByCountry() {
  const cached = readCache("add-countries.json", {});
  for (const { name, ids, min } of COUNTRIES) {
    for (const country of ids) {
      const key = `${name}:${country}:${min}`;
      if (cached[key]) continue;
      const rows = await sparql(`SELECT ?p (SAMPLE(?s0) AS ?s) WHERE { hint:Query hint:optimizer "None".
        ?p wdt:P27 wd:${country}. ?p wikibase:sitelinks ?s0. FILTER(?s0 >= ${min}) ?p wdt:P570 ?d. ?p wdt:P31 wd:Q5. } GROUP BY ?p`);
      cached[key] = rows.map((r) => [r.p, Number(r.s)]);
      console.log(key, rows.length);
      writeCache("add-countries.json", cached);
    }
  }
  return new Set(Object.values(cached).flat().map(([id]) => id));
}

async function heartsPlayers() {
  const cached = readCache("add-hearts.json", null);
  if (cached) return cached;
  const rows = await sparql(`SELECT ?p ?from ?to WHERE { ?p p:P54 ?s. ?s ps:P54 wd:${HEARTS}. ?p wdt:P31 wd:Q5. FILTER EXISTS { ?p wdt:P570 ?d }
    OPTIONAL { ?s pq:P580 ?from } OPTIONAL { ?s pq:P582 ?to } }`);
  const spells = {};
  for (const r of rows) (spells[r.p] ??= []).push([r.from?.slice(0, 4) ?? null, r.to?.slice(0, 4) ?? null]);
  writeCache("add-hearts.json", spells);
  console.log("hearts players who have died:", Object.keys(spells).length);
  return spells;
}

const values = (ids) => `VALUES ?p { ${ids.map((i) => "wd:" + i).join(" ")} }`;

/** Every birth and death date, with how exact it is and which calendar it was written in. */
const dates = (ids) => cachedBatches("wd-dates.json", ids, 250, 1, async (batch) => {
  const out = {};
  for (const [k, prop] of [["b", "P569"], ["d", "P570"]]) {
    for (const r of await sparql(`SELECT ?p ?t ?pr ?cal ?rank ?circa WHERE { ${values(batch)} ?p p:${prop} ?s. ?s psv:${prop} [wikibase:timeValue ?t; wikibase:timePrecision ?pr; wikibase:timeCalendarModel ?cal]; wikibase:rank ?rank.
      OPTIONAL { ?s pq:P1480 ?c. VALUES ?c { wd:Q5727902 wd:Q18122778 wd:Q18603603 wd:Q30230067 } BIND(1 AS ?circa) } }`)) {
      ((out[r.p] ??= { b: [], d: [] })[k]).push({ t: r.t.replace(/T.*/, ""), prec: Number(r.pr), cal: r.cal === "Q1985786" ? "J" : "G", rank: r.rank.replace(/.*#|Rank$/g, ""), ...(r.circa && { circa: 1 }) });
    }
  }
  return out;
});

/** Name, description, number of languages, sex, how they died, what they did, and the English Wikipedia article. */
const facts = (ids) => cachedBatches("wd-facts.json", ids, 200, 3, async (batch) => {
  const out = Object.fromEntries(batch.map((id) => [id, {}]));
  for (const r of await sparql(`SELECT ?p ?en ?gb ?mul ?desc ?s ?title WHERE { ${values(batch)} ?p wikibase:sitelinks ?s.
    OPTIONAL { ?p rdfs:label ?en. FILTER(LANG(?en)="en") } OPTIONAL { ?p rdfs:label ?gb. FILTER(LANG(?gb)="en-gb") } OPTIONAL { ?p rdfs:label ?mul. FILTER(LANG(?mul)="mul") }
    OPTIONAL { ?p schema:description ?desc. FILTER(LANG(?desc)="en") }
    OPTIONAL { ?a schema:about ?p; schema:isPartOf <https://en.wikipedia.org/>; schema:name ?title } }`)) {
    Object.assign(out[r.p], { name: r.en ?? r.gb ?? r.mul, desc: r.desc ?? "", links: Number(r.s), title: r.title });
  }
  // P21 sex or gender, P1196 manner of death, P106 occupation, P1399 convicted of, P102 party
  for (const r of await sparql(`SELECT ?p ?prop ?x WHERE { ${values(batch)} VALUES (?prop ?w) { ("sex" wdt:P21) ("manner" wdt:P1196) ("job" wdt:P106) ("crime" wdt:P1399) ("party" wdt:P102) } ?p ?w ?x }`)) {
    (out[r.p][r.prop] ??= []).push(r.x);
  }
  return out;
});

/** Other names people go by: "JFK", "Lawrence of Arabia". */
const aliases = (ids) => cachedBatches("wd-aliases.json", ids, 250, 1, async (batch) => {
  const out = Object.fromEntries(batch.map((id) => [id, []]));
  for (const r of await sparql(`SELECT ?p ?a WHERE { ${values(batch)} ?p skos:altLabel ?a. FILTER(LANG(?a) IN ("en","en-gb","mul")) }`)) out[r.p].push(r.a);
  return out;
});

/** The opening of each English Wikipedia article, which is where it gives the dates. Used to check ours. */
const intros = (titles) => cachedBatches("wiki-intros.json", titles, 20, 1, async (batch) => {
  const out = {};
  let more = {};
  do {
    const j = await wikipedia({ action: "query", prop: "extracts", exintro: "1", explaintext: "1", exlimit: "20", redirects: "1", titles: batch.join("|"), ...more });
    const from = new Map([...(j.query?.normalized ?? []), ...(j.query?.redirects ?? [])].map((r) => [r.to, r.from]));
    for (const page of j.query?.pages ?? []) {
      let title = page.title;
      for (let i = 0; i < 3 && !batch.includes(title) && from.has(title); i++) title = from.get(title);
      if (page.extract) out[title] = page.extract.slice(0, 900);
    }
    more = j.continue ?? null;
  } while (more);
  return out;
});

const added = new Set([...(await idsByCountry()), ...Object.keys(await heartsPlayers())]);
const all = [...new Set([...shipped.map((p) => p.id), ...added])];
console.log(`${shipped.length} shipped, ${all.length - shipped.length} candidates to add`);
// These don't depend on each other, so they run side by side; Wikidata allows five queries at once from one address.
const [d, f] = await Promise.all([dates(all), facts(all), aliases(all)]);

// Wikipedia is slow going (about an hour), so the people who most need checking come first: the Hearts players, then
// anyone who has shipped and lived by the old calendar or has more than one date, then recent deaths, to be sure of them.
const hearts = readCache("add-hearts.json", {});
const onList = new Set(shipped.map((p) => p.id));
const doubtful = (id) => ["b", "d"].some((k) => {
  const best = (d[id]?.[k] ?? []).filter((x) => x.rank !== "Deprecated");
  return new Set(best.map((x) => x.t)).size > 1 || best.some((x) => x.cal === "J" || (x.prec === 11 && x.t < "1753"));
});
const recent = (id) => (d[id]?.d ?? []).some((x) => x.t >= "2020" && !x.t.startsWith("-"));
const need = (id) => (id in hearts ? 0 : doubtful(id) && onList.has(id) ? 1 : recent(id) ? 2 : doubtful(id) ? 3 : onList.has(id) ? 4 : 5);
const queue = all.filter((id) => f[id]?.title).map((id) => [need(id), -f[id].links, f[id].title]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
console.log("to check against Wikipedia, by need:", [0, 1, 2, 3, 4, 5].map((n) => queue.filter((q) => q[0] === n).length).join(" + "));
await intros([...new Set(queue.map((q) => q[2]))]);
console.log("done");
