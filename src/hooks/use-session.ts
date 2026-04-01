"use client";

import { useSession as useBetterAuthSession } from "@/lib/auth-client";
import { signIn, signUp, signOut } from "@/lib/auth-client";

export function useSession() {
  const session = useBetterAuthSession();
  return {
    user: session.data?.user ?? null,
    session: session.data?.session ?? null,
    isLoading: session.isPending,
  };
}

export { signIn, signUp, signOut };

export const signInWithGoogle = () =>
  signIn.social({ provider: "google", callbackURL: "/" });
