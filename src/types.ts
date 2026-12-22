export type Kind = "open" | "watch" | "closed";
export type MarkState = "interested" | "applied" | "interview" | "won" | "rejected" | "later" | "ignored";
/** Applied, and every stage that can follow it. */
export const APPLIED_STATES: MarkState[] = ["applied", "interview", "won", "rejected"];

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
  /** Whether we can apply: "yes", "blocker" or "unclear", with the scout's short reason. */
  apply?: "yes" | "blocker" | "unclear" | "";
  apply_reason?: string;
  /** What is still unclear, what we must do about it, and a message ready to send to the organiser. */
  flags?: ("my" | "sy" | "global")[];
  source?: string;
  open_to?: Record<"my" | "sy", { v: "yes" | "no" | "unknown"; note: string }>;
  ask?: { missing?: string; ours?: string; question?: string; to?: string } | null;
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
export interface KitLink { id: string; label: string; url: string; by: string; at: string }
export interface Answer { id: string; question: string; answer: string; by: string; at: string }

export type View =
  | "open" | "priority" | "mine" | "updates" | "applied"
  | "interested" | "later" | "ignored" | "closed" | "reports" | "kit";

export const VIEWS: View[] = ["open", "priority", "mine", "updates", "applied", "interested", "later", "ignored", "closed", "reports", "kit"];
export const LIST_VIEWS: View[] = ["open", "mine", "interested", "applied", "later", "ignored"];

export const STATE_LABEL: Record<MarkState, string> = {
  interested: "مهتمين", applied: "قدّمنا", interview: "مقابلة", won: "ربحنا", rejected: "ما قبلونا", later: "للمستقبل", ignored: "تجاهلناها",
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

export const APPLY_LABEL: Record<"yes" | "blocker" | "unclear", string> = {
  yes: "فينا نقدّم", blocker: "في عائق", unclear: "الأهلية مش واضحة",
};
