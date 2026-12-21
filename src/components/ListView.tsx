import { useMemo, useRef, useState, useEffect } from "react";
import type { Funding } from "../useFunding";
import { FILTERABLE, NO_FILTERS, filteredRows, listRows, type Filters } from "../selectors";
import { typeLabel, type View } from "../types";
import { DatePicker } from "./DatePicker";
import { OpportunityRow } from "./OpportunityRow";

const HINTS: Partial<Record<View, string>> = {
  mine: "الفرص يلي إنت ماسكها. غيّر مين ماسك الفرصة من صفحة التفاصيل.",
  applied: "كل يلي قدّمتوا عليه، مع تاريخ التقديم وشو صار بعده. حطّوا بالملاحظات شو بعتّوا ومين بيتابع.",
  later: "الفرص يلي حطّيتوها للمستقبل، والبرامج يلي بتناسبنا بس دورتها الجاية لسا ما فتحت (الموظف بيضيفها).",
  ignored: "يلي تجاهلتوها. الموظف بيضل يفحصها بس ما بيطلعها بالمستعجل.",
  interested: "يلي حاططينها بعينكن ولسا ما قدّمتوا.",
};

function emptyMessage(view: View, hasOpen: boolean): string {
  switch (view) {
    case "open": return hasOpen ? "ما في شي بيطابق البحث. امسح الفلاتر وجرّب كمان مرة." : "لسا ما في فرص. أول ما يخلص الموظف اليومي بتطلع هون.";
    case "mine": return "لسا ما ماسك ولا فرصة. افتح تفاصيل أي فرصة واختار اسمك تحت «مين ماسكها».";
    case "interested": return "لسا ما علّمتوا شي إنكن مهتمين فيه.";
    case "applied": return "لسا ما قدّمتوا على شي. لما تقدّموا اكبسوا «قدّمنا» على الفرصة.";
    case "later": return "لسا ما في شي للمستقبل.";
    default: return "ما تجاهلتوا شي.";
  }
}

interface Props { view: View; f: Funding; me: string; onOpen: (key: string) => void }

export function ListView({ view, f, me, onOpen }: Props) {
  const [flt, setFlt] = useState<Filters>(NO_FILTERS);
  const [more, setMore] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setFlt((cur) => ({ ...cur, [k]: v }));

  // "/" jumps to the search box, like most web apps.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || /INPUT|TEXTAREA|SELECT/.test((document.activeElement as HTMLElement)?.tagName)) return;
      if (document.querySelector(".panel")) return;
      e.preventDefault();
      search.current?.focus();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const types = useMemo(() => [...new Set(f.data.open.map((o) => o.type).filter((t): t is string => !!t))].sort(), [f.data.open]);
  const base = listRows(view, f, me);
  const rows = filteredRows(view, f, me, flt);
  const hint = HINTS[view];
  const extra = (flt.type ? 1 : 0) + (flt.ver ? 1 : 0) + (flt.noEq ? 1 : 0) + (flt.canApply ? 1 : 0);
  const anyFilter = !!(flt.q || flt.date || extra);
  // When every row is new (the scout's first day), a "new" badge on each one says nothing.
  const showNew = base.some((o) => o.first_seen !== f.data.today);

  return (
    <section>
      {FILTERABLE.includes(view) && (
        <>
          <div className="bar">
            <input ref={search} type="search" placeholder="ابحث بالاسم أو الجهة أو الشروط" aria-label="بحث" value={flt.q} onChange={(e) => set("q", e.target.value)} />
            <DatePicker rows={base} value={flt.date} mode={flt.dateMode} onPick={(date, dateMode) => setFlt((c) => ({ ...c, date, dateMode }))} />
            <button type="button" className={"fbtn" + (extra ? " on" : "")} aria-expanded={more} onClick={() => setMore(!more)}>
              فلاتر{extra ? ` (${extra})` : ""}
            </button>
            <select className="fsel" aria-label="الترتيب" value={flt.sort} onChange={(e) => set("sort", e.target.value as Filters["sort"])}>
              <option value="deadline">أقرب موعد</option><option value="fit">الأنسب إلنا</option><option value="new">الأجدد</option>
            </select>
          </div>
          {more && (
            <div className="bar sub">
              <select className="fsel" aria-label="النوع" value={flt.type} onChange={(e) => set("type", e.target.value)}>
                <option value="">كل الأنواع</option>
                {types.map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}
              </select>
              <select className="fsel" aria-label="التأكد" value={flt.ver} onChange={(e) => set("ver", e.target.value)}>
                <option value="">متأكدين أو لا</option><option value="verified">متأكد منها بس</option><option value="check">بدها تأكيد بس</option>
              </select>
              <label><input type="checkbox" checked={flt.noEq} onChange={(e) => set("noEq", e.target.checked)} /> بلا حصة من الشركة</label>
              <label><input type="checkbox" checked={flt.canApply} onChange={(e) => set("canApply", e.target.checked)} /> خبّي يلي فيها عائق</label>
            </div>
          )}
        </>
      )}
      {hint && <p className="hint vhint">{hint}</p>}
      {view === "applied" && base.length > 0 && <Outcomes f={f} keys={base.map((o) => o.key)} />}
      <p className="count">
        {rows.length === 1 ? "فرصة وحدة" : rows.length + " فرصة"}
        {anyFilter && <> <button type="button" className="linkbtn" onClick={() => setFlt((c) => ({ ...NO_FILTERS, sort: c.sort }))}>امسح الفلاتر</button></>}
      </p>
      <div className="list">
        {rows.length
          ? rows.map((o) => <OpportunityRow key={o.key} o={o} f={f} me={me} onOpen={onOpen} showNew={showNew} />)
          : <div className="empty">{emptyMessage(view, f.data.open.length > 0)}</div>}
      </div>
    </section>
  );
}

/** "Applied to 5: 1 at interview, 1 won, 2 not accepted, 1 still waiting." */
function Outcomes({ f, keys }: { f: Funding; keys: string[] }) {
  const n = (st: string) => keys.filter((k) => f.marks[k]?.state === st).length;
  const parts = [
    n("interview") && `${n("interview")} وصلنا فيها للمقابلة`,
    n("won") && `ربحنا ${n("won")}`,
    n("rejected") && `${n("rejected")} ما قبلونا`,
    n("applied") && `${n("applied")} لسا ناطرين ردّهن`,
  ].filter(Boolean);
  return (
    <div className="outcomes">
      <b>قدّمنا على {keys.length}</b>
      {parts.length > 0 && <span>{parts.join("، ")}.</span>}
      <span className="hint">لما يردّوا عليكن غيّروا الحالة من زر الحالة (وصلنا للمقابلة، ربحنا، ما قبلونا).</span>
    </div>
  );
}
