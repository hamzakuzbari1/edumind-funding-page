import type { Item } from "../types";

/** Only https links are ever rendered as links. */
export const safeUrl = (u?: string): string => (/^https:\/\//i.test(u || "") ? (u as string) : "");

/** True for "No ..." / "لا ..." in the equity column. */
export const noEquity = (o: Item | { equity?: string }): boolean => /^(no|none|non|لا|بلا)/i.test((o.equity || "").trim());

export const plural = (n: number, one: string, many: string): string => (n === 1 ? one : `${n} ${many}`);

/** Arabic counting: one, two, a few (3 to 10), then the singular again. */
export const oppCount = (n: number): string => (n === 1 ? "فرصة وحدة" : n === 2 ? "فرصتين" : n >= 3 && n <= 10 ? `${n} فرص` : `${n} فرصة`);

export const nameFromEmail = (e: string, me: string | null): string => (!e ? "" : e === me ? "أنت" : e.split("@")[0]);
