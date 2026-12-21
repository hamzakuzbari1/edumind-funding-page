// In-memory stand-in for the Supabase client, used only when the app is built with VITE_FAKE=1.
// Sign-in works with the password "testpass1". Everything is kept in memory and lost on reload.
/* eslint-disable @typescript-eslint/no-explicit-any */

const ME = "hamza.kuzbari1@gmail.com";
const MEMBERS = [ME, "abeer@example.com"];

export function createFake() {
  const tables: Record<string, any[]> = { marks: [], notes: [], tasks: [], owners: [], kit_links: [], answers: [] };
  let session: any = new URLSearchParams(location.search).has("in") ? { user: { email: ME } } : null;
  const listeners: Array<(ev: string, s: any) => void> = [];
  const fire = (ev: string) => listeners.forEach((f) => f(ev, session));
  let n = 0;

  function from(table: string) {
    const st: { op: string; rows: any[]; filters: Array<[string, any]>; single: boolean } = { op: "select", rows: [], filters: [], single: false };
    const run = async () => {
      if (table === "funding_data") {
        const d = await (await fetch("fake-data.json")).json();
        return { data: { data: d, updated_at: d.generated_at }, error: null };
      }
      const t = tables[table];
      const match = (r: any) => st.filters.every(([k, v]) => r[k] === v);
      if (st.op === "insert") {
        const out = st.rows.map((r) => ({ id: "id-" + ++n, done: false, at: new Date().toISOString(), ...r }));
        t.push(...out);
        return { data: st.single ? out[0] : out, error: null };
      }
      if (st.op === "upsert") {
        st.rows.forEach((r) => { const i = t.findIndex((x) => x.key === r.key); if (i >= 0) t[i] = { ...t[i], ...r }; else t.push(r); });
        return { data: null, error: null };
      }
      if (st.op === "update") { t.filter(match).forEach((r) => Object.assign(r, st.rows[0])); return { data: null, error: null }; }
      if (st.op === "delete") { tables[table] = t.filter((r) => !match(r)); return { data: null, error: null }; }
      return { data: t.filter(match).map((r) => ({ ...r })), error: null };
    };
    const b: any = {
      select() { return b; }, order() { return b; },
      eq(k: string, v: any) { st.filters.push([k, v]); return b; },
      maybeSingle() { st.single = true; return b; }, single() { st.single = true; return b; },
      insert(r: any) { st.op = "insert"; st.rows = [].concat(r); return b; },
      upsert(r: any) { st.op = "upsert"; st.rows = [].concat(r); return b; },
      update(r: any) { st.op = "update"; st.rows = [r]; return b; },
      delete() { st.op = "delete"; return b; },
      then(res: any, rej: any) { return run().then(res, rej); },
    };
    return b;
  }

  return {
    from,
    rpc: async () => ({ data: MEMBERS, error: null }),
    auth: {
      getSession: async () => ({ data: { session } }),
      onAuthStateChange(f: (ev: string, s: any) => void) {
        listeners.push(f);
        return { data: { subscription: { unsubscribe() { listeners.splice(listeners.indexOf(f), 1); } } } };
      },
      signOut: async () => { session = null; fire("SIGNED_OUT"); return { error: null }; },
      signInWithPassword: async ({ email, password }: any) => {
        if (password !== "testpass1") return { error: { message: "Invalid login credentials" } };
        session = { user: { email } }; fire("SIGNED_IN"); return { error: null };
      },
      signUp: async ({ email }: any) => {
        if (!email.endsWith("@gmail.com")) return { data: { session: null }, error: { message: "Database error saving new user" } };
        session = { user: { email } }; fire("SIGNED_IN"); return { data: { session }, error: null };
      },
      signInWithOtp: async () => ({ error: null }),
      updateUser: async ({ password }: any) => (password.length < 8 ? { error: { message: "Password should be at least 8 characters" } } : { error: null }),
    },
  };
}
