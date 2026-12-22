import { useMemo, useRef, useState, useEffect } from "react";
import type { Funding } from "../useFunding";
import { FILTERABLE, NO_FILTERS, filteredRows, listRows, type Filters } from "../selectors";
import { typeLabel, type Item, type View } from "../types";
import { oppCount } from "../lib/text";
import { DateBoard, DaysList } from "./DayViews";
import { OpportunityRow } from "./OpportunityRow";

/** The three ways to look at a list: everything, one group per day, or one day picked from a calendar. */
type Layout = "all" | "days" | "date";
const LAYOUTS: Array<[Layout, string]> = [["all", "الكل"], ["days", "الأيام"], ["date", "التاريخ"]];
const LAYOUT_KEY = "edumind-layout";
const savedLayout = (): Layout => LAYOUTS.find(([v]) => v === localStorage.getItem(LAYOUT_KEY))?.[0] ?? "all";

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
  const [layout, setLayout] = useState<Layout>(savedLayout);
  const pickLayout = (v: Layout) => { setLayout(v); localStorage.setItem(LAYOUT_KEY, v); };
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
  const anyFilter = !!(flt.q || extra);
  // When every row is new (the scout's first day), a "new" badge on each one says nothing.
  const showNew = base.some((o) => o.first_seen !== f.data.today);
  const switchable = FILTERABLE.includes(view) && base.length > 0;
  const shown: Layout = switchable ? layout : "all";
  const row = (o: Item, badge = showNew) => <OpportunityRow key={o.key} o={o} f={f} me={me} onOpen={onOpen} showNew={badge} />;
  const empty = <div className="list"><div className="empty">{emptyMessage(view, f.data.open.length > 0)}</div></div>;
  const clear = anyFilter && <button type="button" className="linkbtn" onClick={() => setFlt((c) => ({ ...NO_FILTERS, sort: c.sort }))}>امسح الفلاتر</button>;

  return (
    <section>
      {switchable && (
        <div className="seg layouts" role="group" aria-label="طريقة العرض">
          {LAYOUTS.map(([v, label]) => <button key={v} type="button" aria-pressed={layout === v} onClick={() => pickLayout(v)}>{label}</button>)}
        </div>
      )}
      {FILTERABLE.includes(view) && (
        <>
          <div className="bar">
            <input ref={search} type="search" placeholder="ابحث بالاسم أو الجهة أو الشروط" aria-label="بحث" value={flt.q} onChange={(e) => set("q", e.target.value)} />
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
      {shown === "all" && (
        <>
          <p className="count">{oppCount(rows.length)}{clear}</p>
          {rows.length ? <div className="list">{rows.map((o) => row(o))}</div> : empty}
        </>
      )}
      {shown === "days" && (
        <>
          {clear && <p className="count">{oppCount(rows.length)}{clear}</p>}
          {/* The scout's last run gets a heading even when it found nothing, so a quiet day is visible. */}
          <DaysList rows={rows} row={(o) => row(o, false)} lastRun={view === "open" && !anyFilter ? f.data.today : ""} filtering={anyFilter} empty={empty} />
        </>
      )}
      {shown === "date" && (
        <>
          {clear && <p className="count">{oppCount(rows.length)}{clear}</p>}
          <DateBoard rows={rows} row={(o) => row(o, false)} />
        </>
      )}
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
