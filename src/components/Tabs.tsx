import { useEffect, useRef, useState } from "react";
import type { View } from "../types";

const MAIN: Array<[View, string]> = [
  ["open", "الفرص"], ["mine", "شغلي"], ["interested", "مهتمين"], ["applied", "قدّمنا"], ["later", "للمستقبل"], ["updates", "التحديثات"], ["kit", "عدّة التقديم"],
];
const MORE: Array<[View, string]> = [["ignored", "تجاهلناها"], ["closed", "مستبعدة ومنتهية"], ["reports", "التقارير اليومية"]];

interface Props { view: View; counts: Partial<Record<View, number | string>>; onChange: (v: View) => void }

/** The main tabs, plus a "more" menu for the ones that are only looked at now and then. */
export function Tabs({ view, counts, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const inMore = MORE.find(([v]) => v === view);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); removeEventListener("keydown", esc); };
  }, [open]);

  // Keep the chosen tab in sight on narrow screens, where the row scrolls sideways.
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const n = nav.current, el = n?.querySelector<HTMLElement>("[aria-selected=true]");
    if (!n || !el) return;
    const a = n.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (r.left < a.left) n.scrollLeft -= a.left - r.left + 8;
    else if (r.right > a.right) n.scrollLeft += r.right - a.right + 8;
  }, [view]);

  const count = (v: View) => (counts[v] !== undefined && counts[v] !== "" ? <i>{counts[v]}</i> : null);

  return (
    <div className="tabsrow">
      <nav className="tabs" role="tablist" aria-label="الأقسام" ref={nav}>
        {MAIN.map(([v, label]) => (
          <button key={v} role="tab" aria-selected={view === v} onClick={() => onChange(v)}>{label}{count(v)}</button>
        ))}
      </nav>
      <div className="smenu" ref={box}>
        <button type="button" className={"tabmore" + (inMore ? " on" : "")} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {inMore ? inMore[1] : "المزيد"}
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
        </button>
        {open && (
          <div className="mlist" role="menu">
            {MORE.map(([v, label]) => (
              <button key={v} type="button" role="menuitemradio" aria-checked={view === v} onClick={() => { setOpen(false); onChange(v); }}>
                {label}{count(v)}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
