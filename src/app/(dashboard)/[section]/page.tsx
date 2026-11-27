import { notFound, redirect } from "next/navigation";

import { legacySectionAliases } from "@/config/navigation";

/**
 * Every navigation item now has its own page, so this catch-all exists only to
 * forward the older paths that were renamed when the menu was restructured.
 * Anything else is a genuine 404 — a silent fallback page would hide typos in
 * links instead of surfacing them.
 */
type SectionPageProps = { params: Promise<{ section: string }> };

export default async function LegacySectionRedirect({ params }: SectionPageProps) {
  const { section } = await params;
  const target = legacySectionAliases[`/${section}`];
  if (!target) notFound();
  redirect(target);
}
