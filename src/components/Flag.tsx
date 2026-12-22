import type { Opportunity } from "../types";

const NAMES = { my: "ماليزيا", sy: "سوريا" };

const ART = {
  my: (
    <svg width="26" height="13" viewBox="0 0 28 14" aria-hidden="true">
      <path fill="#fff" d="M0 0h28v14H0z" />
      <path stroke="#cc0001" d="M0 .5h28M0 2.5h28M0 4.5h28M0 6.5h28M0 8.5h28M0 10.5h28M0 12.5h28" />
      <path fill="#010066" d="M0 0h14v8H0z" />
      <circle fill="#fc0" cx="5.2" cy="4" r="3" />
      <circle fill="#010066" cx="6.1" cy="4" r="2.5" />
      <polygon fill="#fc0" points="9.40,1.70 9.63,2.98 10.40,1.93 10.05,3.18 11.20,2.57 10.35,3.54 11.64,3.49 10.45,4.00 11.64,4.51 10.35,4.46 11.20,5.43 10.05,4.82 10.40,6.07 9.63,5.02 9.40,6.30 9.17,5.02 8.40,6.07 8.75,4.82 7.60,5.43 8.45,4.46 7.16,4.51 8.35,4.00 7.16,3.49 8.45,3.54 7.60,2.57 8.75,3.18 8.40,1.93 9.17,2.98" />
    </svg>
  ),
  sy: (
    <svg width="20" height="13" viewBox="0 0 27 18" aria-hidden="true">
      <path fill="#007a3d" d="M0 0h27v6H0z" />
      <path fill="#fff" d="M0 6h27v6H0z" />
      <path fill="#000" d="M0 12h27v6H0z" />
      <g fill="#ce1126">
        <polygon points="7.00,6.50 7.59,8.19 9.38,8.23 7.95,9.31 8.47,11.02 7.00,10.00 5.53,11.02 6.05,9.31 4.62,8.23 6.41,8.19" />
        <polygon points="13.50,6.50 14.09,8.19 15.88,8.23 14.45,9.31 14.97,11.02 13.50,10.00 12.03,11.02 12.55,9.31 11.12,8.23 12.91,8.19" />
        <polygon points="20.00,6.50 20.59,8.19 22.38,8.23 20.95,9.31 21.47,11.02 20.00,10.00 18.53,11.02 19.05,9.31 17.62,8.23 19.41,8.19" />
      </g>
    </svg>
  ),
};

/** The country a programme is run for, or "global" with where it comes from. The details panel says how sure we are
    that each of us can apply. Flags are drawn here because Windows shows flag emoji as two letters. */
export function Flags({ o }: { o: Opportunity }) {
  const global = o.flags?.includes("global");
  const countries = (o.flags ?? []).filter((c): c is "my" | "sy" => c !== "global");
  if (!global && !countries.length && !o.source) return null;
  return (
    <span className="flags">
      {global ? <span className="origin">{o.source ? `عالمية من ${o.source}` : "عالمية"}</span>
        : countries.length ? countries.map((c) => <span key={c} className="flag" role="img" aria-label={NAMES[c]} title={NAMES[c]}>{ART[c]}</span>)
        : <span className="origin">{o.source}</span>}
    </span>
  );
}

/** The same thing in words, for the details panel. */
export function openToText(o: Opportunity): string {
  if (!o.open_to) return "";
  const word = { yes: "نعم", no: "لا", unknown: "مش أكيد" };
  return (["my", "sy"] as const)
    .map((c) => `${NAMES[c]}: ${word[o.open_to![c].v]}${o.open_to![c].note ? ` (${o.open_to![c].note})` : ""}`)
    .join("\n");
}
