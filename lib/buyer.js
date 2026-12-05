"use client";

import { useEffect, useState } from "react";
import { supabase } from "./supabase";

export function useBuyer() {
  const [user, setUser] = useState(undefined);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser((previous) => previous?.id && previous.id === session?.user.id ? previous : session?.user ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return user;
}
