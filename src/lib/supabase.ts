import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createFake } from "./fake";

// The project URL and the publishable key are public by design.
// What protects the data is row level security in the database: only signed-in members of the allowed list can read or write anything.
const SUPABASE_URL = "https://spxxxnsykxqaalfxsuyd.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_j0sBWPlCj5S237xq6cJBFA_91L6RjMe";

// VITE_FAKE=1 swaps in an in-memory stand-in so the UI can be tested without a real account. It is left out of normal builds.
export const supabase: SupabaseClient = import.meta.env.VITE_FAKE
  ? (createFake() as unknown as SupabaseClient)
  : createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
