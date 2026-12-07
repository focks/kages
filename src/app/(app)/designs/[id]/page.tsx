"use client";

// Old address of a design's page. A design system is a Kage now, opened at its one link /k/<uuid>, so this only
// resolves the design id to that link (get_design, like any client) and replaces the URL. A design not yet
// migrated, or one this person cannot open, lands on the list of design systems instead.
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { op } from "@/components/dashboard/kage-ui";

export default function DesignRedirect() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  useEffect(() => {
    let live = true;
    op<{ uuid: string | null }>("get_design", { id: decodeURIComponent(id) })
      .then((d) => live && router.replace(d.uuid ? `/k/${d.uuid}` : "/kages?kind=design-system"))
      .catch(() => live && router.replace("/kages?kind=design-system"));
    return () => { live = false; };
  }, [id, router]);
  return <main className="grid min-h-[50svh] place-items-center p-6 text-sm text-muted-foreground">Opening the design system…</main>;
}
