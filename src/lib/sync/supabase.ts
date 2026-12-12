"use client";

import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

/**
 * Browser Supabase client. Only the public URL and anon (publishable) key are used here;
 * every table is protected by Row Level Security (supabase/migrations/0001_init.sql), so a
 * user can only ever read or write their own rows.
 */
let client: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key ? createClient(url, key, { auth: { flowType: "pkce", persistSession: true, detectSessionInUrl: true } }) : null;
  return client;
}

export const authConfigured = () => !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Current session (null when signed out or when auth isn't configured). */
export function useSession(): { session: Session | null; ready: boolean } {
  const [state, setState] = useState<{ session: Session | null; ready: boolean }>({ session: null, ready: !authConfigured() });
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let active = true;
    sb.auth.getSession().then(({ data }) => active && setState({ session: data.session, ready: true }));
    const { data } = sb.auth.onAuthStateChange((_e, session) => active && setState({ session, ready: true }));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  return state;
}
