import { useEffect, useRef, useState } from "react";
import type { View } from "../types";

export const TAB_LABELS: Array<[View, string]> = [
  ["open", "الفرص"], ["mine", "شغلي"], ["updates", "آخر التحديثات"], ["calendar", "التقويم"], ["applied", "قدّمنا عليها"],
  ["interested", "مهتمين فيها"], ["later", "للمستقبل"], ["ignored", "تجاهلناها"], ["closed", "مستبعدة ومنتهية"], ["reports", "التقارير اليومية"],
];

interface Props { view: View; counts: Partial<Record<View, number | string>>; onChange: (v: View) => void }

export function Tabs({ view, counts, onChange }: Props) {
  const nav = useRef<HTMLElement>(null);
  const [more, setMore] = useState(false);

  // Fade the edge while more tabs are scrolled out of sight, so it is clear the row scrolls.
  useEffect(() => {
    const el = nav.current;
    if (!el) return;
    const check = () => setMore(el.scrollWidth - el.clientWidth - Math.abs(el.scrollLeft) > 4);
    check();
    el.addEventListener("scroll", check, { passive: true });
    addEventListener("resize", check);
    return () => { el.removeEventListener("scroll", check); removeEventListener("resize", check); };
  }, []);

  // Keep the selected tab in view when the page opens on a tab that starts off-screen.
  useEffect(() => { nav.current?.querySelector<HTMLElement>("[aria-selected=true]")?.scrollIntoView({ block: "nearest", inline: "nearest" }); }, [view]);

  return (
    <nav className={"tabs" + (more ? " more" : "")} role="tablist" aria-label="الأقسام" ref={nav}>
      {TAB_LABELS.map(([v, label]) => (
        <button key={v} role="tab" aria-selected={view === v} onClick={() => onChange(v)}>
          {label}{counts[v] !== undefined && counts[v] !== "" ? <i>{counts[v]}</i> : null}
        </button>
      ))}
    </nav>
  );
}
