import type { Funding } from "./useFunding";
import { PRIORITY_DAYS, daysLeft } from "./lib/dates";
import { noEquity } from "./lib/text";
import { APPLIED_STATES, type Item, type MarkState, type View } from "./types";

export const stateOf = (f: Funding, key: string): MarkState | "" => f.marks[key]?.state ?? "";

/** The rows shown on a list tab. */
export function listRows(view: View, f: Funding, me: string): Item[] {
  const st = (k: string) => stateOf(f, k);
  if (view === "open") return f.items.filter((o) => o._k === "open" && !["ignored", "later", "won", "rejected"].includes(st(o.key)));
  if (view === "applied") return f.items.filter((o) => APPLIED_STATES.includes(st(o.key) as MarkState));
  if (view === "mine") return f.items.filter((o) => f.owners[o.key] === me && o._k !== "closed");
  if (view === "later") {
    const marked = f.items.filter((o) => st(o.key) === "later");
    const have = new Set(marked.map((o) => o.key));
    return [...marked, ...f.items.filter((o) => o._k === "watch" && !have.has(o.key) && st(o.key) !== "ignored")];
  }
  return f.items.filter((o) => st(o.key) === view);
}

/** The one thing worth knowing before opening a row: can we apply? */
export function statusOf(f: Funding, o: Item): { label: string; tone: "ok" | "bad" | "dim" } | null {
  if (o._k !== "open" || APPLIED_STATES.includes(stateOf(f, o.key) as MarkState)) return null;
  if (o.apply === "yes") return { label: "فينا نقدّم", tone: "ok" };
  if (o.apply === "blocker") return { label: "في عائق", tone: "bad" };
  if (o.apply === "unclear") return { label: "الأهلية مش واضحة", tone: "dim" };
  return null;
}

export interface Due { o: Item; d: number }

/** Upcoming deadlines we have not applied to, soonest first. */
export function deadlines(f: Funding, me: string): Due[] {
  return listRows("open", f, me)
    .filter((o) => !APPLIED_STATES.includes(stateOf(f, o.key) as MarkState))
    .map((o) => ({ o, d: daysLeft(o.deadline) }))
    .filter((x): x is Due => x.d !== null && x.d >= 0)
    .sort((a, b) => a.d - b.d);
}

/** The ones to work on now. Something we are barred from entering is not a priority, however close it is. */
export const priorities = (f: Funding, me: string): Due[] => deadlines(f, me).filter((x) => x.d <= PRIORITY_DAYS && x.o.apply !== "blocker");

export type DateMode = "found" | "deadline";
export interface Filters { q: string; type: string; ver: string; noEq: boolean; canApply: boolean; sort: "deadline" | "fit" | "new" }
export const NO_FILTERS: Filters = { q: "", type: "", ver: "", noEq: false, canApply: false, sort: "deadline" };

/** The date a row is filed under in the date view: the day the scout found it, or its deadline. */
export const dateOf = (o: Item, mode: DateMode): string => (mode === "found" ? o.first_seen : o.deadline) ?? "";

/** Tabs where the search and filter bar is shown. */
export const FILTERABLE: View[] = ["open", "mine", "interested", "applied", "later"];

export function filteredRows(view: View, f: Funding, me: string, flt: Filters): Item[] {
  const q = flt.q.trim().toLowerCase();
  const useFilters = FILTERABLE.includes(view);
  const rows = listRows(view, f, me).filter((o) =>
    !useFilters || (
      (!q || [o.name, o.organiser, o.eligibility, o.region, o.type, o.amount, o.why, o.reason, o.detail].join(" ").toLowerCase().includes(q))
      && (!flt.type || o.type === flt.type)
      && (!flt.ver || o.verification === flt.ver)
      && (!flt.noEq || noEquity(o))
      && (!flt.canApply || o.apply !== "blocker")
    ));
  const dl = (o: Item) => { const d = daysLeft(o.deadline); return d === null || d < 0 ? 1e9 : d; };
  const fit = (o: Item) => o.fit ?? 0;
  if (view === "applied") return rows.sort((a, b) => String(f.marks[b.key]?.at).localeCompare(String(f.marks[a.key]?.at)));
  if (flt.sort === "fit") return rows.sort((a, b) => fit(b) - fit(a) || dl(a) - dl(b));
  if (flt.sort === "new") return rows.sort((a, b) => (b.first_seen || "").localeCompare(a.first_seen || "") || dl(a) - dl(b));
  return rows.sort((a, b) => dl(a) - dl(b) || fit(b) - fit(a));
}
