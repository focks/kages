"use client";

// One design system, browsable: overview, brand book, colours, type, scales, components and source. Read-only
// for members; admins edit through the same editor Settings uses. `/designs` itself still 308s to
// /settings#designs (redirects.ts), which links here.
import { useParams } from "next/navigation";
import { DesignPage } from "@/components/dashboard/designs/design-page";

export default function DesignRoute() {
  const { id } = useParams<{ id: string }>();
  return <DesignPage id={decodeURIComponent(id)} />;
}
