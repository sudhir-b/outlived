// Step 2 of 2: brings src/data/people.json up to date and writes src/data/more.json, from what gather-people.mjs
// downloaded. Uses no network, and running it again changes nothing.
// Run: node scripts/extend-people.mjs
//
// people.json is the list that has shipped. Its people are on phones by id, so nobody is ever dropped from it. This
// corrects their dates and names, and adds what search and the wording need. more.json is everyone who can be searched
// for but isn't suggested: mostly British, and the Hearts players.
import { readFileSync, writeFileSync } from "node:fs";
import { today } from "../src/lib/dates.ts";
import { fold } from "../src/lib/search.ts";
import { ALSO, DESCRIPTIONS, HALL_OF_FAME, LEAVE_OUT, NAMES, QUIET, SPELLS } from "./lib/by-hand.mjs";
import { lifespan } from "./lib/lifespans.mjs";
import { soundsAlive } from "./lib/openings.mjs";
import { readCache } from "./lib/wikidata.mjs";

const file = (name) => new URL(`../src/data/${name}`, import.meta.url);
const shipped = JSON.parse(readFileSync(file("people.json"), "utf8"));
const facts = readCache("wd-facts.json", {}), aliases = readCache("wd-aliases.json", {}), intros = readCache("wiki-intros.json", {});
const spells = { ...readCache("add-hearts.json", {}), ...SPELLS };

const opening = (id) => intros[facts[id].title];

const count = {};
const tally = (what) => { count[what] = (count[what] ?? 0) + 1; };

// Names --------------------------------------------------------------------------------------------------------------

const bare = (title) => title?.replace(/\s*\([^)]*\)$/, "");

/**
 * Wikipedia's title: it's the name people know ("Lord Kelvin", "Queen Victoria"), and it's looked after better than
 * Wikidata's, which had "Kuan Yew Lee" and "Christian Dopplerr".
 */
function nameOf(id) {
  const name = facts[id].name.replace(/\s+/g, " "), title = bare(facts[id].title);
  if (NAMES[id]) return NAMES[id];
  if (!title || /^(Death|Murder|Killing|Disappearance|Assassination) of /.test(title)) return name;
  // "Edward III" needs his country, and "Horatio Nelson" doesn't need ", 1st Viscount Nelson".
  if (name.startsWith(`${title} of `) || name.startsWith(`${title}, Holy Roman`)) return name;
  const [, who, peerage] = title.match(/^(.+), \d+(?:st|nd|rd|th) \w+ (.+)$/) ?? [];
  return who && (who === name || who.endsWith(` ${peerage}`)) ? who : title;
}

/** Other names someone goes by, folded for search. Only ones that bring a word their own name doesn't have. */
function akaOf(id, name) {
  const { title, name: label } = facts[id];
  const known = fold(name).split(" "), kept = [];
  const others = [...new Set((aliases[id] ?? []).map(fold))].sort((a, b) => a.length - b.length || (a < b ? -1 : 1));
  for (const a of new Set([fold(bare(title) ?? ""), fold(label), ...(ALSO[id] ?? []).map(fold), ...others])) {
    if (a.length < 2 || a.length > 40 || kept.length === 24) continue;
    const words = a.split(" ");
    if (words.every((w) => known.some((k) => k.startsWith(w)))) continue;
    kept.push(a);
    known.push(...words);
  }
  return kept.join("|") || undefined;
}

// Descriptions -------------------------------------------------------------------------------------------------------

const MONTH = "Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?";
const DATES = String.raw`(?:\b(?:c|ca|fl|b|d|born|died|circa|lived|between|about|or|and|to|in|BCE?|CE|AD|${MONTH})\b\.?|(?<=\d)s\b|(?<=born)|C\.E\.|AD(?=\d)|death at \d+ years|[\d\s–—\-−‑?/,.*†~;:])+`;
/** A description without birth and death dates, which are shown beside it anyway: "(1685–1750)", ", born 1942". */
function tidy(text) {
  let t = text.normalize("NFC").replace(/（/g, "(").replace(/）/g, ")").replace(/[‐‑－]/g, "-").replace(/\s+/g, " ").trim();
  t = t.replace(/(\d)\s?[-–]\s?(?=\d)/g, "$1–").replace(/\((r\.|reigned|ruled)(?=\d)/g, "($1 ");
  t = t.replace(/\((?:c\. ?)?\d+–\d+[;,] (?=r\.|ruled|reigned)/, "(");
  t = t.replace(new RegExp(String.raw`[\s–-]*[(\[](?=[^)\]]*\d)${DATES}(?:[)\]]|$)`, "gi"), "");
  t = t.replace(/^\d{4}–\d{4},\s*/, "");
  t = t.replace(new RegExp(String.raw`(?<!\b(?:from|between|in|during|until|and|r\.|ruled|reigned))[\s,;]+(?=[^,;]*\d{3})(?:born|died|lived|b\.|d\.|\*|†|\d{4}–)${DATES}$`, "i"), "");
  t = t.replace(/\s+([;,.)])/g, "$1").replace(/\(\s+/g, "(").replace(/\. ?\(/g, " (").replace(/^[\s;,.]+|(?:,? lived)?[\s;,.]*$/g, "");
  return t && t[0].toUpperCase() + t.slice(1);
}

// Who's left out ----------------------------------------------------------------------------------------------------

const ageAt = (p) => p.death.y - p.birth.y - (p.precision !== "year" && (p.death.m < p.birth.m || (p.death.m === p.birth.m && p.death.d < p.birth.d)) ? 1 : 0);
const SUICIDE = "Q10737";
/** Kept out of the lists and Surprise me. */
const isQuiet = (p) => p.id in QUIET || ageAt(p) < 18 || (p.death.y >= 1940 && !!facts[p.id].manner?.includes(SUICIDE));
/** Deaths from this year on are only taken from Wikidata once Wikipedia's article has been read too. */
const RECENT = 2020;
const NOTORIOUS = /\b(serial killer|murderer|sex offender|rapist|pa?edophile|terrorist|murder victim|missing murder|victim of)\b/i;

// Putting someone together ------------------------------------------------------------------------------------------

const SEX = { Q6581097: "m", Q2449503: "m", Q6581072: "f", Q1052281: "f" };
function person(id, desc, themes, rank, had) {
  const life = lifespan(id, had);
  if (!life) return null;
  const name = nameOf(id);
  const sex = [...new Set((facts[id].sex ?? []).map((q) => SEX[q]))];
  // The order matters only to keep the file the same from one run to the next.
  return {
    id, name, desc, birth: life.birth, death: life.death, precision: life.precision, themes, rank,
    sex: sex.length === 1 ? sex[0] : undefined,
    aka: akaOf(id, name),
    julian: life.julian,
  };
}

// The Hearts players ------------------------------------------------------------------------------------------------

const lastPlayed = (id) => Math.max(0, ...spells[id].map(([, to]) => Number(to)));
const inHearts = (id) => (lastPlayed(id) >= 1946 || HALL_OF_FAME.includes(id)) && !(id in LEAVE_OUT);
const NATIONS = "Scottish|English|Irish|Northern Irish|Welsh|French|Danish|Austrian|German|Dutch|Norwegian|Swedish|Finnish|Icelandic|Croatian|Israeli|Canadian|American|South African|Australian|Italian|Trinidadian|Bosnian|Lithuanian";
/** "Hearts 1953–1959 · Scottish footballer". The years come first because a row in the list cuts off the end. */
function heartsDesc(id) {
  const about = `${opening(id) ?? ""} ${facts[id].desc}`;
  const nation = about.match(new RegExp(`\\b(${NATIONS})\\b[^.]*?\\b(footballer|football player|goalkeeper|defender|forward|midfielder|winger)`))?.[1] ?? "Scottish";
  const manager = /\bmanager\b/i.test(facts[id].desc ?? "") || /footballer and (football )?manager|player and manager/i.test(about);
  const years = [];
  for (const [from, to] of spells[id].filter(([from, to]) => from && to).sort()) {
    const last = years.at(-1);
    if (last && from <= last[1]) last[1] = to > last[1] ? to : last[1];
    else years.push([from, to]);
  }
  return `Hearts ${years.map(([from, to]) => (from === to ? from : `${from}–${to}`)).join(" and ")} · ${nation} footballer${manager ? " and manager" : ""}`;
}
const now = today();
/** The group is for looking back at. It leaves out men who died young, and anyone whose family lost them this past year. */
const wellRested = (p) => ageAt(p) >= 40 && (now.y - p.death.y) * 12 + now.m - p.death.m > 12;

// Write them out ----------------------------------------------------------------------------------------------------

const describe = (id) => DESCRIPTIONS[id] ?? tidy(facts[id].desc ?? "");
const warnings = [];
const people = shipped.map((had) => {
  const p = person(had.id, describe(had.id) || had.desc, had.themes, had.rank, had);
  if (!p) throw new Error(`Lost ${had.name}`);
  if (isQuiet(p)) { p.quiet = true; tally("quiet"); }
  if (p.name !== had.name) tally("renamed");
  if (["birth", "death"].some((k) => p[k].y !== had[k].y || p[k].m !== had[k].m || p[k].d !== had[k].d) || p.precision !== had.precision) tally("dates changed");
  if (p.julian) tally("shown in the old calendar");
  if (soundsAlive(opening(p.id) ?? "")) warnings.push(`${p.name} (${p.id}) may still be alive: ${opening(p.id).slice(0, 120)}`);
  return p;
});

const have = new Set(people.map((p) => p.id));
const more = [], hearts = [];
for (const id of Object.keys(facts)) {
  if (have.has(id) || id in LEAVE_OUT || !facts[id].name) continue;
  let p = person(id, describe(id), [], facts[id].links / 10);
  if (!p) { tally("left out: dates not known"); continue; }
  if (p.death.y >= RECENT && !opening(id)) { tally("left out: a recent death that Wikipedia hasn't confirmed"); continue; }
  if (soundsAlive(opening(id) ?? "")) { tally("left out: may still be alive"); warnings.push(`left out ${p.name} (${id}), may still be alive: ${opening(id).slice(0, 120)}`); continue; }
  if (ageAt(p) < 18 || ageAt(p) > 122) { tally("left out: died a child, or can't be right"); continue; }
  if (NOTORIOUS.test(p.desc)) { tally("left out: killers and their victims"); continue; }
  if (id in spells && inHearts(id) && wellRested(p)) { p = { ...p, desc: DESCRIPTIONS[id] ?? heartsDesc(id) }; hearts.push(p); }
  else if (id in spells && facts[id].links < 15) { tally("left out: other Hearts players"); continue; }
  more.push(p);
}
more.sort((a, b) => b.rank - a.rank || (a.id < b.id ? -1 : 1));

if (people.length !== shipped.length || people.some((p, i) => p.id !== shipped[i].id)) throw new Error("people.json must keep everyone it had, in order");
if (new Set([...people, ...more].map((p) => p.id)).size !== people.length + more.length) throw new Error("Somebody is in twice");
writeFileSync(file("people.json"), JSON.stringify(people));
writeFileSync(file("more.json"), JSON.stringify(more));
console.log(`people.json: ${people.length}. more.json: ${more.length}, ${hearts.length} of them Hearts players.`);
for (const [what, n] of Object.entries(count)) console.log(`  ${what}: ${n}`);
for (const w of warnings) console.log("CHECK", w);
if (process.argv.includes("--hearts")) for (const p of hearts.sort((a, b) => (a.name < b.name ? -1 : 1))) console.log(p.name, "|", p.desc, "|", p.birth.y, p.death.y, p.precision, ageAt(p), "|", p.aka ?? "");
