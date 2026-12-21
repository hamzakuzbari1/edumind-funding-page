import type { Item } from "../types";

/** Only https links are ever rendered as links. */
export const safeUrl = (u?: string): string => (/^https:\/\//i.test(u || "") ? (u as string) : "");

/** True for "No ..." / "لا ..." in the equity column. */
export const noEquity = (o: Item | { equity?: string }): boolean => /^(no|none|non|لا|بلا)/i.test((o.equity || "").trim());

export const plural = (n: number, one: string, many: string): string => (n === 1 ? one : `${n} ${many}`);

export const nameFromEmail = (e: string, me: string | null): string => (!e ? "" : e === me ? "أنت" : e.split("@")[0]);
