import { useMemo, useRef, useState, useEffect } from "react";
import type { Funding } from "../useFunding";
import { FILTERABLE, NO_FILTERS, filteredRows, type Filters } from "../selectors";
import type { View } from "../types";
import { OpportunityRow } from "./OpportunityRow";

const HINTS: Partial<Record<View, string>> = {
  mine: "الفرص يلي إنت ماسكها. غيّر مين ماسك الفرصة من صفحة التفاصيل.",
  applied: "كل يلي علّمتوا عليه «قدّمنا»، مع تاريخ التقديم. حطّوا بالملاحظات شو بعتّوا ومين بيتابع.",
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
  const rows = filteredRows(view, f, me, flt);
  const hint = HINTS[view];

  return (
    <section>
      {FILTERABLE.includes(view) && (
        <div className="bar">
          <input ref={search} type="search" placeholder="ابحث بالاسم أو الجهة أو الشروط" aria-label="بحث" value={flt.q} onChange={(e) => set("q", e.target.value)} />
          <select aria-label="النوع" value={flt.type} onChange={(e) => set("type", e.target.value)}>
            <option value="">كل الأنواع</option>
            {types.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select aria-label="التأكد" value={flt.ver} onChange={(e) => set("ver", e.target.value)}>
            <option value="">كل حالات التأكد</option><option value="verified">متأكد منها</option><option value="check">بدها تأكيد</option>
          </select>
          <select aria-label="الترتيب" value={flt.sort} onChange={(e) => set("sort", e.target.value as Filters["sort"])}>
            <option value="deadline">أقرب موعد</option><option value="fit">الأنسب إلنا</option><option value="new">الأجدد</option>
          </select>
          <label><input type="checkbox" checked={flt.noEq} onChange={(e) => set("noEq", e.target.checked)} /> بلا حصة من الشركة</label>
        </div>
      )}
      {hint && <p className="hint vhint">{hint}</p>}
      <p className="count">{rows.length === 1 ? "فرصة وحدة" : rows.length + " فرصة"}</p>
      <div className="list">
        {rows.length
          ? rows.map((o) => <OpportunityRow key={o.key} o={o} f={f} me={me} onOpen={onOpen} />)
          : <div className="empty">{emptyMessage(view, f.data.open.length > 0)}</div>}
      </div>
    </section>
  );
}
