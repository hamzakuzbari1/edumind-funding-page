import { useEffect, useRef } from "react";
import type { View } from "../types";
import { Caret, Menu } from "./Menu";

export type Counts = Partial<Record<View, number | string>>;
interface Props { view: View; counts: Counts; me: string; onChange: (v: View) => void; onPassword: () => void; onSignOut: () => void }

type Entry = [View, string];
const HOME: Entry[] = [["open", "الفرص"], ["priority", "أولوية"], ["updates", "التحديثات"]];
const OURS: Entry[] = [["mine", "شغلي"], ["interested", "مهتمين"], ["applied", "قدّمنا"], ["later", "للمستقبل"]];
const KIT: Entry = ["kit", "عدّة التقديم"];
const ARCHIVE: Entry[] = [["reports", "التقارير اليومية"], ["closed", "مستبعدة ومنتهية"], ["ignored", "تجاهلناها"]];

function Account({ me, onPassword, onSignOut, up }: Pick<Props, "me" | "onPassword" | "onSignOut"> & { up?: boolean }) {
  return (
    <Menu className="avatar" label={"الحساب: " + me} button={me.slice(0, 1).toUpperCase()} up={up}>
      {(close) => <>
        <span className="mhead first" dir="ltr">{me}</span>
        <button type="button" role="menuitem" onClick={() => { close(); onPassword(); }}>غيّر كلمة السر</button>
        <button type="button" role="menuitem" onClick={() => { close(); onSignOut(); }}>طلاع</button>
      </>}
    </Menu>
  );
}

/** Wide screens: every section in one quiet column, grouped by what it is for. */
export function Sidebar({ view, counts, me, onChange, onPassword, onSignOut }: Props) {
  const group = (title: string, entries: Entry[]) => (
    <div className="ngroup">
      {title && <h2>{title}</h2>}
      {entries.map(([v, label]) => (
        <button key={v} type="button" aria-current={view === v ? "page" : undefined} onClick={() => onChange(v)}>
          {label}{counts[v] ? <i className={v === "priority" ? "hot" : undefined}>{counts[v]}</i> : null}
        </button>
      ))}
    </div>
  );
  return (
    <aside className="side">
      <div className="brand">فرص EduMind</div>
      <nav aria-label="الأقسام">
        {group("", HOME)}
        {group("متابعتنا", [...OURS, KIT])}
        {group("الأرشيف", ARCHIVE)}
      </nav>
      <div className="sfoot"><Account me={me} onPassword={onPassword} onSignOut={onSignOut} up /><span dir="ltr">{me.split("@")[0]}</span></div>
    </aside>
  );
}

/** Phones and tablets: the brand, then the main sections in a row with the rest under "more". */
export function TopNav({ view, counts, me, onChange, onPassword, onSignOut }: Props) {
  const more: Entry[] = [["interested", "مهتمين"], KIT, ...ARCHIVE];
  const main: Entry[] = [HOME[0], HOME[1], ...OURS.filter(([v]) => v !== "interested"), HOME[2]];
  const inMore = more.find(([v]) => v === view);

  // Keep the chosen section in sight when the row scrolls sideways.
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const n = row.current, el = n?.querySelector<HTMLElement>("[aria-current]");
    if (!n || !el) return;
    const a = n.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (r.left < a.left) n.scrollLeft -= a.left - r.left + 8;
    else if (r.right > a.right) n.scrollLeft += r.right - a.right + 8;
  }, [view]);

  return (
    <div className="topnav">
      <div className="tbrand"><div className="brand">فرص EduMind</div><Account me={me} onPassword={onPassword} onSignOut={onSignOut} /></div>
      <div className="tabsrow">
        <nav className="tabs" aria-label="الأقسام" ref={row}>
          {main.map(([v, label]) => (
            <button key={v} type="button" aria-current={view === v ? "page" : undefined} onClick={() => onChange(v)}>{label}{v === "priority" && counts[v] ? <i className="hot">{counts[v]}</i> : null}</button>
          ))}
        </nav>
        <Menu className={"tabmore" + (inMore ? " on" : "")} button={<>{inMore ? inMore[1] : "المزيد"}<Caret /></>}>
          {(close) => more.map(([v, label]) => (
            <button key={v} type="button" role="menuitemradio" aria-checked={view === v} onClick={() => { close(); onChange(v); }}>
              {label}{counts[v] ? <i>{counts[v]}</i> : null}
            </button>
          ))}
        </Menu>
      </div>
    </div>
  );
}
