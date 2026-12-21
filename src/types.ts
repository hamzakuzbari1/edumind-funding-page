export type Kind = "open" | "watch" | "closed";
export type MarkState = "interested" | "applied" | "later" | "ignored";

export interface Change { date: string; text: string }

/** One row of the tracker. Open rows have all fields; watch and closed rows only some. */
export interface Opportunity {
  key: string;
  name?: string;
  organiser?: string;
  region?: string;
  type?: string;
  amount?: string;
  equity?: string;
  deadline?: string | null;
  deadline_text?: string;
  eligibility?: string;
  fit?: number;
  verification?: string;
  link?: string;
  first_seen?: string;
  last_checked?: string;
  expected?: string;
  why?: string;
  reason?: string;
  detail?: string;
  changes?: Change[];
}
export type Item = Opportunity & { _k: Kind };

export interface UpdateEntry { date: string; key: string; name: string; text: string }
export interface Report { date: string; markdown: string }

export interface FundingData {
  generated_at: string;
  today: string;
  open: Opportunity[];
  watch: Opportunity[];
  closed: Opportunity[];
  updates: UpdateEntry[];
  reports: Report[];
}

export interface Mark { state: MarkState; by: string; at: string }
export interface Note { id: string; key: string; text: string; by: string; at: string }
export interface Task { id: string; key: string; text: string; done: boolean; by: string; at: string }

export type View =
  | "open" | "mine" | "updates" | "applied"
  | "interested" | "later" | "ignored" | "closed" | "reports";

export const VIEWS: View[] = ["open", "mine", "updates", "applied", "interested", "later", "ignored", "closed", "reports"];
export const LIST_VIEWS: View[] = ["open", "mine", "interested", "applied", "later", "ignored"];

export const STATE_LABEL: Record<MarkState, string> = {
  interested: "مهتمين", applied: "قدّمنا", later: "للمستقبل", ignored: "تجاهلناها",
};
export const VERIFY_LABEL: Record<string, [string, "ok" | "warn"]> = {
  verified: ["متأكد منها", "ok"], check: ["بدها تأكيد", "warn"],
};

/** Plain Arabic names for the tracker's opportunity types. Unknown types are shown as written. */
export const TYPE_LABEL: Record<string, string> = {
  competition: "مسابقة", grant: "منحة", credits: "رصيد مجاني", accelerator: "مسرّعة", incubator: "حاضنة",
  prize: "جائزة", fellowship: "زمالة", investment: "استثمار", loan: "قرض", programme: "برنامج", program: "برنامج",
};
export const typeLabel = (t?: string) => (t ? TYPE_LABEL[t.toLowerCase()] ?? t : "");
