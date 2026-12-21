import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "./lib/supabase";
import { useToast } from "./components/Toast";
import { STATE_LABEL, type FundingData, type Item, type Mark, type MarkState, type Note, type Task } from "./types";

const EMPTY: FundingData = { generated_at: "", today: "", open: [], watch: [], closed: [], updates: [], reports: [] };

export type LoadState = "loading" | "ready" | "denied" | "error";

/** Loads the opportunities (written by the daily scout) plus the team's marks, notes, checklists and owners, and edits them. */
export function useFunding(me: string) {
  const toast = useToast();
  const [state, setState] = useState<LoadState>("loading");
  const [error, setError] = useState("");
  const [data, setData] = useState<FundingData>(EMPTY);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [notes, setNotes] = useState<Note[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [owners, setOwners] = useState<Record<string, string>>({});
  const [members, setMembers] = useState<string[]>([]);
  const busy = useRef(false);

  const loadMine = useCallback(async () => {
    const [m, n, t, o, mem] = await Promise.all([
      supabase.from("marks").select("key,state,by_email,at"),
      supabase.from("notes").select("id,key,text,by_email,at").order("at"),
      supabase.from("tasks").select("id,key,text,done,by_email,at").order("at"),
      supabase.from("owners").select("key,owner_email"),
      supabase.rpc("member_emails"),
    ]);
    if (!m.error) setMarks(Object.fromEntries(m.data.map((r) => [r.key, { state: r.state, by: r.by_email, at: r.at }])));
    if (!n.error) setNotes(n.data.map((r) => ({ id: r.id, key: r.key, text: r.text, by: r.by_email, at: r.at })));
    if (!t.error) setTasks(t.data.map((r) => ({ id: r.id, key: r.key, text: r.text, done: r.done, by: r.by_email, at: r.at })));
    if (!o.error) setOwners(Object.fromEntries(o.data.map((r) => [r.key, r.owner_email])));
    if (!mem.error && Array.isArray(mem.data)) setMembers(mem.data.map((x: unknown) => (typeof x === "string" ? x : String(Object.values(x as object)[0] ?? ""))).filter(Boolean));
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const { data: row, error: err } = await supabase.from("funding_data").select("data,updated_at").eq("id", "main").maybeSingle();
      if (!alive) return;
      if (err) { setError(err.message); setState("error"); return; }
      if (!row) { setState("denied"); return; }
      setData({ ...EMPTY, ...(row.data as Partial<FundingData>) });
      await loadMine();
      if (alive) setState("ready");
    })();
    return () => { alive = false; };
  }, [loadMine]);

  /** Every row of the tracker, tagged with the table it came from. */
  const items = useMemo<Item[]>(() => [
    ...data.open.map((o) => ({ ...o, _k: "open" as const })),
    ...data.watch.map((o) => ({ ...o, _k: "watch" as const })),
    ...data.closed.map((o) => ({ ...o, _k: "closed" as const })),
  ], [data]);

  // ---- marks ----
  const setMark = useCallback(async (key: string, next: MarkState | "") => {
    const before = marks[key] ?? null;
    const apply = async (val: Mark | null): Promise<boolean> => {
      setMarks((cur) => { const c = { ...cur }; if (val) c[key] = val; else delete c[key]; return c; });
      const r = val
        ? await supabase.from("marks").upsert({ key, state: val.state, by_email: me, at: val.at })
        : await supabase.from("marks").delete().eq("key", key);
      if (r.error) {
        setMarks((cur) => { const c = { ...cur }; if (before) c[key] = before; else delete c[key]; return c; });
        toast("ما انحفظ، جرّب كمان مرة.");
        return false;
      }
      return true;
    };
    const val = next ? { state: next, by: me, at: new Date().toISOString() } : null;
    if (await apply(val)) toast(next ? `انحطّت بـ «${STATE_LABEL[next]}»` : "رجعت للقائمة", () => { void apply(before); });
  }, [marks, me, toast]);

  // ---- owners ----
  const setOwner = useCallback(async (key: string, email: string) => {
    const before = owners[key] ?? "";
    setOwners((cur) => { const c = { ...cur }; if (email) c[key] = email; else delete c[key]; return c; });
    const r = email
      ? await supabase.from("owners").upsert({ key, owner_email: email, by_email: me, at: new Date().toISOString() })
      : await supabase.from("owners").delete().eq("key", key);
    if (r.error) {
      setOwners((cur) => { const c = { ...cur }; if (before) c[key] = before; else delete c[key]; return c; });
      toast("ما انحفظ مين ماسكها، جرّب كمان مرة.");
      return;
    }
    toast(email ? (email === me ? "صرت ماسكها" : "انحفظ مين ماسكها") : "ما عاد حدا ماسكها");
  }, [owners, me, toast]);

  // ---- checklist ----
  const addTasks = useCallback(async (key: string, texts: string[]): Promise<boolean> => {
    const rows = texts.map((t) => t.trim().slice(0, 300)).filter(Boolean).map((text) => ({ key, text, by_email: me }));
    if (!rows.length) return false;
    const { data: out, error: err } = await supabase.from("tasks").insert(rows).select("id,key,text,done,by_email,at");
    if (err || !out) { toast("ما انضافت، جرّب كمان مرة."); return false; }
    setTasks((cur) => [...cur, ...out.map((r) => ({ id: r.id, key: r.key, text: r.text, done: r.done, by: r.by_email, at: r.at }))]);
    return true;
  }, [me, toast]);

  const toggleTask = useCallback(async (id: string, done: boolean) => {
    setTasks((cur) => cur.map((t) => (t.id === id ? { ...t, done } : t)));
    const { error: err } = await supabase.from("tasks").update({ done }).eq("id", id);
    if (err) { setTasks((cur) => cur.map((t) => (t.id === id ? { ...t, done: !done } : t))); toast("ما انحفظ، جرّب كمان مرة."); }
  }, [toast]);

  const removeTask = useCallback(async (id: string) => {
    const t = tasks.find((x) => x.id === id);
    if (!t) return;
    setTasks((cur) => cur.filter((x) => x.id !== id));
    const { error: err } = await supabase.from("tasks").delete().eq("id", id);
    if (err) { setTasks((cur) => [...cur, t]); toast("ما انمسحت."); return; }
    toast("انمسحت الشغلة", () => { void addTasks(t.key, [t.text]); });
  }, [tasks, addTasks, toast]);

  // ---- notes ----
  const addNote = useCallback(async (key: string, text: string): Promise<boolean> => {
    const clean = text.trim().slice(0, 4000);
    if (!clean) return false;
    const { data: row, error: err } = await supabase.from("notes").insert({ key, text: clean, by_email: me }).select("id,key,text,by_email,at").single();
    if (err || !row) { toast("ما انحفظت الملاحظة، جرّب كمان مرة."); return false; }
    setNotes((cur) => [...cur, { id: row.id, key: row.key, text: row.text, by: row.by_email, at: row.at }]);
    toast("انحفظت الملاحظة");
    return true;
  }, [me, toast]);

  const removeNote = useCallback(async (id: string) => {
    const n = notes.find((x) => x.id === id);
    if (!n) return;
    setNotes((cur) => cur.filter((x) => x.id !== id));
    const { error: err } = await supabase.from("notes").delete().eq("id", id);
    if (err) { setNotes((cur) => [...cur, n]); toast("ما انمسحت."); return; }
    toast("انمسحت الملاحظة", () => { void addNote(n.key, n.text); });
  }, [notes, addNote, toast]);

  /** Re-reads the team's changes, skipping a refresh that is already running. */
  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try { await loadMine(); } finally { busy.current = false; }
  }, [loadMine]);

  return { state, error, data, items, marks, notes, tasks, owners, members, setMark, setOwner, addTasks, toggleTask, removeTask, addNote, removeNote, refresh };
}

export type Funding = ReturnType<typeof useFunding>;
