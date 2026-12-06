// POST /invite/<token>/accept: redeem the invite for the signed-in user, then open their new workspace in the
// dashboard. Every refusal goes back to the invite page as ?error=<code>. Same-origin only (crossSiteWrite):
// the session cookie rides along on a cross-site form post, and accepting changes what the user can see.

import { getSessionUser } from "@/server/identity";
import { acceptInvite } from "@/server/members";
import { crossSiteWrite } from "@/server/web-safety";

export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const origin = new URL(req.url).origin;
  const back = (code: string) => Response.redirect(`${origin}/invite/${encodeURIComponent(token)}?error=${code}`, 303);
  if (crossSiteWrite(req)) return new Response("cross-site requests cannot accept an invite", { status: 403 });
  const user = await getSessionUser(req);
  if (!user) return Response.redirect(`${origin}/login?next=${encodeURIComponent(`/invite/${token}`)}`, 303);
  // Only a provider-verified address proves the person is the one the invite was sent to; an unconfirmed
  // email/password signup could otherwise claim someone else's invite.
  if (!user.email || !user.email_confirmed_at) return back("unverified_email");
  try {
    const r = await acceptInvite(token, { id: user.id, email: user.email });
    return r.ok ? Response.redirect(`${origin}/kages?ws=${encodeURIComponent(r.workspace)}`, 303) : back(r.code);
  } catch (e) {
    console.error("invite accept failed:", e);
    return back("unavailable");
  }
}
