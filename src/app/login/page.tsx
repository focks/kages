"use client";

// Sign-in page (Google OAuth via Supabase). Reached only when auth is enabled —
// locally there's no login and nothing redirects here. If someone opens it on an
// install without the NEXT_PUBLIC Supabase vars, we say so rather than crash.

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AUTH_CALLBACK_PATH, AUTH_RETURN_COOKIE } from "@/server/host-routing";
import { safeNext } from "@/server/web-safety";

const configured = !!process.env.NEXT_PUBLIC_SUPABASE_URL && !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}

function LoginForm() {
  const searchParams = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(searchParams.get("error") === "auth");


  async function signIn() {
    setBusy(true);
    setError(false);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const { origin, protocol } = window.location;
      const next = new URL(safeNext(searchParams.get("next") || "/onboarding", origin));
      const path = next.pathname + next.search + next.hash;
      const secure = protocol === "https:" ? "; Secure" : "";
      // Supabase can return through its Site URL without the original query parameters.
      document.cookie = `${AUTH_RETURN_COOKIE}=${encodeURIComponent(path)}; Path=${AUTH_CALLBACK_PATH}; Max-Age=900; SameSite=Lax${secure}`;
      const { data, error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: new URL(AUTH_CALLBACK_PATH, origin).href, skipBrowserRedirect: true },
      });
      if (error || !data.url) throw error ?? new Error("Missing Google redirect");
      window.location.assign(data.url);
    } catch {
      setError(true);
      setBusy(false);
    }
  }

  return (
    <div className="grid min-h-svh place-items-center bg-background p-6">
      <div className="w-full max-w-sm rounded-xl border bg-card p-8 text-center shadow-pop">
        <div className="mx-auto mb-4 grid size-10 place-items-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">Kg</div>
        <h1 className="font-display text-xl font-[650] tracking-[-0.01em]">Sign in to Kages</h1>
        <p className="mt-1 text-sm text-muted-foreground">An artifactory for agents.</p>
        {error && (
          <p role="alert" className="mt-4 text-sm text-destructive">
            Google sign-in didn’t complete. Try again in this browser.
          </p>
        )}
        {configured ? (
          <Button className="mt-6 w-full" onClick={signIn} disabled={busy}>
            {busy ? "Opening Google…" : "Continue with Google"}
          </Button>
        ) : (
          <p className="mt-6 text-sm text-destructive">Authentication isn’t configured on this deployment.</p>
        )}
      </div>
    </div>
  );
}
