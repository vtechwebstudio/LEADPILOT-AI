import {
  useCallback, useEffect, useMemo, useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { isSupabaseConfigured, setupMessage, supabase } from "./supabase";
import { AuthContext, type AuthValue } from "./authContext";
import type { Profile } from "./types";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(Boolean(supabase));

  const refreshProfile = useCallback(async () => {
    if (!supabase) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setProfile(null);
      return;
    }
    const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (error) throw new Error(error.message);
    setProfile(data as Profile | null);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) throw error;
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    }).catch((error: unknown) => {
      console.error("Unable to load session:", error);
      if (active) setLoading(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setLoading(false);
      if (!nextSession) setProfile(null);
      else queueMicrotask(() => { void refreshProfile().catch((error: unknown) => console.error("Unable to load profile:", error)); });
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshProfile]);

  const requireClient = useCallback(() => {
    if (!supabase) throw new Error(setupMessage);
    return supabase;
  }, []);
  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await requireClient().auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }, [requireClient]);
  const signUp = useCallback(async (email: string, password: string, fullName: string) => {
    const { error } = await requireClient().auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) throw new Error(error.message);
  }, [requireClient]);
  const signOut = useCallback(async () => {
    const { error } = await requireClient().auth.signOut();
    if (error) throw new Error(error.message);
  }, [requireClient]);

  const value = useMemo<AuthValue>(() => ({
    user: session?.user ?? null,
    session,
    profile,
    loading,
    configured: isSupabaseConfigured,
    signIn,
    signUp,
    signOut,
    refreshProfile,
  }), [session, profile, loading, refreshProfile, signIn, signOut, signUp]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
