import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { Funding } from "../useFunding";
import { MONTHS, daysLeft, fmtDate, localToday, urgency } from "../lib/dates";
import { stateOf } from "../selectors";
import { APPLIED_STATES, type MarkState, type View } from "../types";

interface HeaderProps {
  f: Funding;
  me: string;
  onSignOut: () => void;
  onPassword: () => void;
  onOpen: (key: string) => void;
  onGoto: (v: View) => void;
}

export function Header({ f, me, onSignOut, onPassword, onOpen, onGoto }: HeaderProps) {
  const { data } = f;
  const stamp = data.generated_at ? `آخر تحديث ${fmtDate(data.generated_at)}، الساعة ${data.generated_at.slice(11, 16)}` : "";
  return (
    <header className="top">
      <div className="wrap">
        <div className="toprow">
          <div>
            <h1>فرص تمويل EduMind</h1>
            <p className="updated">{f.state === "loading" ? "عم يحمّل…" : f.state === "error" ? "ما قدرت حمّل البيانات: " + f.error : stamp}</p>
          </div>
          <Account me={me} onPassword={onPassword} onSignOut={onSignOut} />
        </div>
        {f.state === "ready" && <>
          <Overview f={f} me={me} onGoto={onGoto} />
          <Runway f={f} onOpen={onOpen} onGoto={onGoto} />
        </>}
      </div>
    </header>
  );
}

/** One round button with the user's initial; the email, password and sign-out sit in its menu. */
function Account({ me, onPassword, onSignOut }: { me: string; onPassword: () => void; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="smenu acct" ref={box}>
      <button type="button" className="avatar" aria-haspopup="menu" aria-expanded={open} aria-label={"الحساب: " + me} onClick={() => setOpen(!open)}>
        {me.slice(0, 1).toUpperCase()}
      </button>
      {open && (
        <div className="mlist" role="menu">
          <span className="mhead first" dir="ltr">{me}</span>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onPassword(); }}>غيّر كلمة السر</button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); onSignOut(); }}>طلاع</button>
        </div>
      )}
    </div>
  );
}

interface Tile { key: string; label: string; value: number; note: string; tone: "sky" | "amber" | "mint" | "lav"; go: View }

/** Four calm numbers at the top: what is open, what is due soon, what we can apply to, and what we applied to. */
function Overview({ f, me, onGoto }: { f: Funding; me: string; onGoto: (v: View) => void }) {
  const { data, items } = f;
  const open = data.open.filter((o) => !["ignored", "later", "won", "rejected"].includes(stateOf(f, o.key)));
  const dated = open
    .map((o) => ({ o, d: daysLeft(o.deadline) }))
    .filter((x): x is { o: typeof x.o; d: number } => x.d !== null && x.d >= 0)
    .sort((a, b) => a.d - b.d);
  const soon = dated.filter((x) => x.d <= 30);
  const can = open.filter((o) => o.apply === "yes");
  const applied = items.filter((o) => APPLIED_STATES.includes(stateOf(f, o.key) as MarkState));
  const won = applied.filter((o) => stateOf(f, o.key) === "won").length;
  const newToday = data.open.filter((o) => o.first_seen === data.today).length;
  const mine = items.filter((o) => f.owners[o.key] === me && o._k !== "closed").length;
  const next = dated[0];

  const tiles: Tile[] = [
    { key: "open", label: "فرص مفتوحة", value: open.length, tone: "sky", go: "open",
      note: newToday && newToday < open.length ? `${newToday} انضافوا اليوم` : mine ? `إنت ماسك ${mine}` : "كل الفرص يلي لسا فينا نلحقها" },
    { key: "soon", label: "موعدها خلال شهر", value: soon.length, tone: "amber", go: "open",
      note: next ? `أقربها ${next.o.name} بعد ${next.d} يوم` : "ما في مواعيد قريبة" },
    { key: "can", label: "فينا نقدّم عليها", value: can.length, tone: "mint", go: "open",
      note: can.length ? "بدون عائق بالشروط" : "شوف الأهلية بالتفاصيل" },
    { key: "applied", label: "قدّمنا عليها", value: applied.length, tone: "lav", go: "applied",
      note: won ? `ربحنا ${won}` : applied.length ? "ناطرين الردود" : "لسا ما قدّمنا على شي" },
  ];

  return (
    <div className="overview">
      {tiles.map((t) => (
        <button key={t.key} type="button" className={"tile " + t.tone} onClick={() => onGoto(t.go)}>
          <span className="tl"><i aria-hidden="true" />{t.label}</span>
          <b className="num">{t.value}</b>
          <span className="tn" dir="auto">{t.note}</span>
        </button>
      ))}
    </div>
  );
}

const SPAN = 120, LANE_H = 40, LANES = 5;

/** A four-month strip: today on the right, each upcoming deadline placed by how far away it is. */
function Runway({ f, onOpen, onGoto }: { f: Funding; onOpen: (k: string) => void; onGoto: (v: View) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const W = Math.max(width, 300);
  const LW = W < 480 ? 112 : W < 700 ? 132 : 176;
  const candidates = f.data.open.filter((o) => stateOf(f, o.key) !== "ignored");
  const placed = candidates
    .map((o) => ({ o, d: daysLeft(o.deadline) }))
    .filter((x): x is { o: typeof x.o; d: number } => x.d !== null && x.d >= 0 && x.d <= SPAN)
    .sort((a, b) => a.d - b.d);

  const ends: number[] = Array(LANES).fill(-1e9);
  const marks = placed.map((x) => {
    const px = 10 + (x.d / SPAN) * (W - 20);
    const flip = px + LW > W - 4;
    const a = flip ? px - LW : px, b = flip ? px : px + LW;
    let lane = ends.findIndex((e) => e < a - 6);
    if (lane < 0) lane = ends.indexOf(Math.min(...ends));
    ends[lane] = b;
    return { ...x, px, flip, lane };
  });
  const used = marks.length ? Math.max(...marks.map((m) => m.lane)) + 1 : 1;

  const ticks: Array<{ label: string; right: number }> = [];
  const [ty, tm, td] = localToday().split("-").map(Number);
  for (let i = 1; i <= SPAN; i++) {
    const dt = new Date(Date.UTC(ty, tm - 1, td + i));
    const right = 10 + (i / SPAN) * (W - 20);
    if (dt.getUTCDate() === 1 && right > 54) ticks.push({ label: MONTHS[dt.getUTCMonth()], right });
  }
  const later = candidates.filter((o) => { const d = daysLeft(o.deadline); return d === null || d > SPAN; }).length;

  return (
    <section className="runway" aria-labelledby="rw-title">
      <div className="rwhead">
        <h2 id="rw-title">المواعيد الجاية</h2>
        <span className="hint">الـ 4 شهور الجاية، اليوم عاليمين</span>
      </div>
      <div className="rw" ref={wrap}>
        <div className="rwi" style={{ width: W, height: 44 + used * LANE_H + 10 }}>
          <div className="axis" />
          <span className="tick now" style={{ right: 8 }}>اليوم</span>
          {ticks.map((t) => <span key={t.label + t.right} className="tick" style={{ right: t.right }}>{t.label}</span>)}
          {marks.map((m) => {
            const own = f.owners[m.o.key] || ["applied", "interested"].includes(stateOf(f, m.o.key));
            const base: CSSProperties = { ...(m.flip ? { left: W - m.px } : { right: m.px }), bottom: 32 + m.lane * LANE_H + 12, maxWidth: LW };
            const style = { ...base, "--h": `${13 + m.lane * LANE_H}px` } as CSSProperties;
            return (
              <button key={m.o.key} className={`mk ${urgency(m.d)}${m.flip ? " flip" : ""}${own ? " mine" : ""}`} style={style} onClick={() => onOpen(m.o.key)} title={m.o.name}>
                <span className="lb" dir="auto">{m.o.name || m.o.key}</span>
                <span className="dd">{m.d === 0 ? "آخر يوم اليوم" : m.d === 1 ? "باقي يوم" : `باقي ${m.d} يوم`}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div className="rwfoot">
        {!placed.length && "ما في ولا موعد خلال 4 شهور. "}
        {later ? <>في كمان {later} فرص موعدها أبعد أو مفتوحة دايماً. <button onClick={() => onGoto("open")}>شوفها بالقائمة</button></> : "النقطة الصفرا يعني حدا منا ماسكها أو علّمها."}
      </div>
    </section>
  );
}
