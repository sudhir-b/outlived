import { Outlive, Person, ageInWords } from "./people";

type Words = { they: string; them: string; their: string; were: string };
const HE: Words = { they: "he", them: "him", their: "his", were: "was" };
const SHE: Words = { they: "she", them: "her", their: "her", were: "was" };
const THEY: Words = { they: "they", them: "them", their: "their", were: "were" };
export const words = (p: Person): Words => (p.sex === "m" ? HE : p.sex === "f" ? SHE : THEY);

/** "Leonardo da Vinci", "Basil II and Ingrid Bergman", or "Basil II and 3 others". */
export function namesOnDay(day: Outlive[]): string {
  const [a, b] = day.map((o) => o.person.name);
  if (day.length === 1) return a;
  return day.length === 2 ? `${a} and ${b}` : `${a} and ${day.length - 1} others`;
}

/**
 * The reminder for one day. It says you're as old as they ever were, which is exactly true on the day, rather than
 * that you've beaten them: plenty of people on the list died young, or badly.
 */
export function reminder(day: Outlive[]): { title: string; body: string } {
  const title = namesOnDay(day);
  const ages = [...new Set(day.map((o) => ageInWords(o.person)))];
  // People share a day because they lived the same number of days, so there's nearly always just the one age.
  const aged = (who: string) => (ages.length === 1 ? ` ${who} died aged ${ages[0]}.` : "");
  if (day.length === 1) {
    const w = words(day[0].person);
    return { title, body: `Today you're as old as ${w.they} ever ${w.were}.${aged(w.they[0].toUpperCase() + w.they.slice(1))}` };
  }
  if (day.length === 2) return { title, body: `Today you're as old as they ever were.${aged("They")}` };
  const names = day.map((o) => o.person.name);
  const list = names.length <= 4 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : `${names.slice(0, 3).join(", ")} and ${names.length - 3} more`;
  return { title, body: `Today you're as old as ${list} ever were.${aged("They")}` };
}
