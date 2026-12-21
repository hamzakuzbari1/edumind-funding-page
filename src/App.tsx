import { useCallback, useEffect, useState } from "react";
import { supabase } from "./lib/supabase";
import { Calendar } from "./components/Calendar";
import { DetailsPanel } from "./components/DetailsPanel";
import { Header } from "./components/Header";
import { ListView } from "./components/ListView";
import { Login } from "./components/Login";
import { PasswordDialog } from "./components/PasswordDialog";
import { ClosedTable, Reports, UpdatesFeed } from "./components/SimpleViews";
import { Tabs } from "./components/Tabs";
import { listRows } from "./selectors";
import { useAuth } from "./useAuth";
import { useFunding } from "./useFunding";
import { LIST_VIEWS, VIEWS, type View } from "./types";

/** The address bar keeps the page: "#calendar" opens a tab, "#o-<key>" opens an opportunity's details. */
function readHash(): { view: View; open: string | null } {
  const h = location.hash.slice(1);
  if ((VIEWS as string[]).includes(h)) return { view: h as View, open: null };
  if (h.startsWith("o-")) return { view: "open", open: decodeURIComponent(h.slice(2)) };
  return { view: "open", open: null };
}

export default function App() {
  const { me, ready } = useAuth();
  if (!ready) return null;
  if (!me) return <Login />;
  return <Signed me={me} />;
}

function Signed({ me }: { me: string }) {
  const f = useFunding(me);
  const [route, setRoute] = useState(readHash);
  const [pwOpen, setPwOpen] = useState(false);
  const { view, open: openKey } = route;

  useEffect(() => {
    const onHash = () => setRoute(readHash());
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  const go = useCallback((v: View) => { history.replaceState(null, "", "#" + v); setRoute({ view: v, open: null }); }, []);
  const openItem = useCallback((key: string) => { history.replaceState(null, "", "#o-" + encodeURIComponent(key)); setRoute((r) => ({ ...r, open: key })); }, []);
  const closeItem = useCallback(() => { setRoute((r) => { history.replaceState(null, "", "#" + r.view); return { ...r, open: null }; }); }, []);

  // Pick up the other person's changes: every minute and whenever the tab comes back to the front, but never while a panel is open.
  const { refresh } = f;
  useEffect(() => {
    const tick = () => { if (!document.hidden && !openKey) void refresh(); };
    const id = setInterval(tick, 60000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [refresh, openKey]);

  const signOut = () => { void supabase.auth.signOut(); };

  if (f.state === "denied") {
    return (
      <section className="wrap">
        <div className="login">
          <h2>ما عندك صلاحية</h2>
          <p className="hint">الإيميل <span dir="ltr">{me}</span> مش بالقائمة المسموحة، أو لسا ما في بيانات.</p>
          <p className="alt"><button className="btn" onClick={signOut}>طلاع</button></p>
        </div>
      </section>
    );
  }

  const counts: Partial<Record<View, number | string>> = {};
  if (f.state === "ready") {
    LIST_VIEWS.forEach((v) => { counts[v] = listRows(v, f, me).length || (v === "open" ? 0 : ""); });
    counts.closed = f.data.closed.length;
    counts.updates = f.data.updates.filter((u) => u.date === f.data.today).length || "";
  }
  const item = openKey ? f.items.find((o) => o.key === openKey) : undefined;

  return (
    <>
      <Header f={f} me={me} onSignOut={signOut} onPassword={() => setPwOpen(true)} onOpen={openItem} onGoto={go} />
      <main className="wrap">
        <Tabs view={view} counts={counts} onChange={go} />
        {f.state === "ready" && (
          <>
            {LIST_VIEWS.includes(view) && <ListView view={view} f={f} me={me} onOpen={openItem} />}
            {view === "updates" && <UpdatesFeed f={f} onOpen={openItem} />}
            {view === "calendar" && <Calendar f={f} onOpen={openItem} />}
            {view === "closed" && <ClosedTable f={f} onOpen={openItem} />}
            {view === "reports" && <Reports f={f} />}
          </>
        )}
      </main>
      {item && <DetailsPanel o={item} f={f} me={me} onClose={closeItem} />}
      <PasswordDialog open={pwOpen} onClose={() => setPwOpen(false)} />
    </>
  );
}
