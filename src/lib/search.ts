import type { Person } from "./people";

// Letters that aren't a plain letter plus an accent, so splitting off the accent leaves them as they were.
const LETTERS: Record<string, string> = { ø: "o", ł: "l", đ: "d", ð: "d", þ: "th", ß: "ss", æ: "ae", œ: "oe", ı: "i", ə: "e" };

/**
 * Text as someone would type it on a plain keyboard: lower case, no accents, no punctuation. Initials are closed up,
 * so "J. R. R. Tolkien", "JRR Tolkien" and "j r r tolkien" all come out the same.
 */
export function fold(text: string): string {
  let t = text.toLowerCase();
  if (/[^\x00-\x7f]/.test(t)) t = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[øłđðþßæœıə]/g, (c) => LETTERS[c]);
  t = t.replace(/['’‘`ʻʼʿʾ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  return t.replace(/\b([a-z]) (?=[a-z]\b)/g, "$1");
}

type Entry = { p: Person; name: string; aka: string; desc: string };
const index = new Map<Person, Entry>();

// Folding thousands of names takes a moment on a phone, so each is done once and kept.
function entry(p: Person): Entry {
  let e = index.get(p);
  if (!e) index.set(p, (e = { p, name: ` ${fold(p.name)}`, aka: p.aka ? `| ${p.aka.replace(/\|/g, "| ")}|` : "", desc: ` ${fold(p.desc)}` }));
  return e;
}

/**
 * Gets everyone ready to search, a slice at a time once the screen has settled, so the first letter typed doesn't
 * wait for thousands of names.
 */
export function warmUp(everyone: () => Person[]): () => void {
  let i = 0;
  let timer: ReturnType<typeof setTimeout>;
  const slice = () => {
    const people = everyone();
    for (const end = Math.min(i + 400, people.length); i < end; i++) entry(people[i]);
    if (i < people.length) timer = setTimeout(slice, 16);
  };
  timer = setTimeout(slice, 500);
  return () => clearTimeout(timer);
}

/**
 * People matching what was typed. Every word has to start a word of theirs, in any order. The closest matches come
 * first: the whole name, then another name they went by, then part of the name, then the description. People who
 * match equally well stay in the order they were given (best known first). If that finds nobody, it allows a slip in
 * each word: "Einstien", "Marylin Monroe".
 */
export function search(people: Person[], typed: string): Person[] {
  const q = fold(typed);
  if (!q) return people;
  const words = q.split(" ").map((w) => ` ${w}`);
  const squashed = q.replace(/ /g, "");
  const tiers: Person[][] = [[], [], [], [], []];
  for (const p of people) {
    const e = entry(p);
    const tier = tierOf(e, q, words, squashed);
    if (tier >= 0) tiers[tier].push(p);
  }
  const found = tiers.flat();
  return found.length ? found : people.filter((p) => almost(entry(p), q.split(" ")));
}

function almost(e: Entry, typed: string[]): boolean {
  const theirs = (e.name + e.aka).split(/[| ]+/);
  return typed.every((t) => theirs.some((w) => w.startsWith(t) || (t.length > 3 && oneSlip(t, w)) || (t.length > 5 && startsWithSlip(t, w))));
}

/** The same for a word that's still being typed: "krushch". */
const startsWithSlip = (t: string, w: string) => w[0] === t[0] && [-1, 0, 1].some((d) => oneSlip(t, w.slice(0, t.length + d)));

/** Whether two words differ by one letter that's wrong, missing or extra, or by two next to each other swapped round. */
function oneSlip(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, x = a.length, y = b.length;
  while (i < x && i < y && a[i] === b[i]) i++;
  while (x > i && y > i && a[x - 1] === b[y - 1]) { x--; y--; }
  return (x - i <= 1 && y - i <= 1) || (x - i === 2 && y - i === 2 && a[i] === b[i + 1] && a[i + 1] === b[i]);
}

function tierOf(e: Entry, q: string, words: string[], squashed: string): number {
  if (e.name === ` ${q}`) return 0;
  if (e.aka.includes(`| ${q}|`)) return 1;
  if (words.every((w) => e.name.includes(w))) return 2;
  if (words.every((w) => e.name.includes(w) || e.aka.includes(w))) return 3;
  // Spaces in the wrong place ("Mac Donald"), or the end of a name ("stein" for Einstein).
  if (squashed.length > 2 && e.name.replace(/ /g, "").includes(squashed)) return 4;
  return words.every((w) => e.name.includes(w) || e.aka.includes(w) || e.desc.includes(w)) ? 4 : -1;
}
