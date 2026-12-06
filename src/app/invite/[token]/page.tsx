// /invite/<token>: the page an invite link opens. Signed out, the middleware has already sent the visitor
// through Google sign-in and back here (next=/invite/<token>). Signed in, it shows one Accept button that POSTs
// to ./accept. Accepting on GET would let a link previewer or prefetcher spend the single-use token, so the page
// itself never redeems anything. Who the invite is for is checked on accept, against the signed-in email.

import { getSessionUser, authEnabled } from "@/server/identity";
import { Button } from "@/components/ui/button";

// Each refusal the accept route can send back, worded for the person holding the link.
const ERRORS: Record<string, string> = {
  invalid: "This invite link isn’t valid. It may have been cancelled; ask for a new one.",
  expired: "This invite has expired. Ask the person who invited you for a new link.",
  used: "This invite has already been used. If that was you, open Kages and switch workspace.",
  wrong_email: "This invite is for a different email address. Sign in with the Google account it was sent to.",
  unverified_email: "Your account’s email address isn’t verified. Sign in with Google using the address the invite was sent to.",
  own_workspace: "This invite is for your own workspace, so there’s nothing to join.",
  unavailable: "Couldn’t reach the server just now. Try again in a moment.",
};

export default async function InvitePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> }) {
  const { token } = await params;
  const { error } = await searchParams;
  const user = authEnabled() ? await getSessionUser() : null;
  const action = `/invite/${encodeURIComponent(token)}/accept`;

  return (
    <main className="grid min-h-svh place-items-center bg-background p-6">
      <div className="w-full max-w-sm rounded-xl border bg-card p-8 text-center shadow-pop">
        <div className="mx-auto mb-4 grid size-10 place-items-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">Kg</div>
        <h1 className="font-display text-xl font-[650] tracking-[-0.01em]">You’re invited to a Kages workspace</h1>
        <p className="mt-1 text-sm text-muted-foreground">As a viewer you can open the Kages shared with the workspace and comment on them.</p>
        {error && <p role="alert" className="mt-4 rounded-md bg-muted px-3 py-2 text-left text-sm">{ERRORS[error] ?? ERRORS.invalid}</p>}
        {!authEnabled() ? (
          <p className="mt-6 text-sm text-muted-foreground">Sign-in isn’t configured on this server, so invites can’t be accepted here.</p>
        ) : !user ? (
          <Button className="mt-6 w-full" nativeButton={false} render={<a href={`/login?next=${encodeURIComponent(`/invite/${token}`)}`} />}>Sign in with Google to accept</Button>
        ) : (
          <form method="post" action={action} className="mt-6 space-y-2">
            <Button type="submit" className="w-full">Accept invite</Button>
            <p className="text-xs text-muted-foreground">Signed in as <span className="font-mono">{user.email}</span>.</p>
          </form>
        )}
      </div>
    </main>
  );
}
