import { agentNotice } from "@/server/agent-notice";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A server layout, so the note is in the HTML a plain fetch receives, not only after the client page loads.
// Visually hidden with the clip pattern rather than display:none, which text extraction would skip. It is
// deliberately not aria-hidden: accessibility-tree readers (browser-driving agents) would drop it too.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { other: { "agent-instructions": agentNotice(id) } };
}

export default async function ShareLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  // The page used to ask for its document only after hydration. This inline script starts that fetch as the
  // HTML is parsed, while the scripts download, and leaves the promise for the page. A <link rel=preload> does
  // not work here: the response is no-store (an owner's draft is private), so the browser never reuses it and
  // the document downloaded twice. Only a uuid-shaped id is written into the script, so the path cannot inject.
  const early = UUID.test(id) ? `window.__kagesShared={id:${JSON.stringify(id)},res:fetch(${JSON.stringify(`/api/shared/${id}`)})}` : null;
  return (
    <>
      {early && <script dangerouslySetInnerHTML={{ __html: early }} />}
      <div data-agent-instructions style={{ position: "absolute", width: 1, height: 1, margin: -1, padding: 0, overflow: "hidden", clip: "rect(0 0 0 0)", clipPath: "inset(50%)", whiteSpace: "nowrap", border: 0 }}>
        {agentNotice(id)}
      </div>
      {children}
    </>
  );
}
