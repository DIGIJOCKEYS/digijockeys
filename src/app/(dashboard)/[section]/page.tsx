import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionLanding } from "@/components/dashboard/section-landing";
import { VirtualOfficePage } from "@/components/virtual-office/virtual-office-page";
import { getNavigationItem, primaryNavigation } from "@/config/navigation";

type SectionPageProps = {
  params: Promise<{ section: string }>;
};

export function generateStaticParams() {
  return primaryNavigation
    .filter((item) => item.href !== "/overview")
    .map((item) => ({ section: item.href.slice(1) }));
}

export async function generateMetadata({ params }: SectionPageProps): Promise<Metadata> {
  const { section } = await params;
  const item = getNavigationItem(`/${section}`);
  return item ? { title: item.label } : {};
}

export default async function SectionPage({ params }: SectionPageProps) {
  const { section } = await params;
  const item = getNavigationItem(`/${section}`);
  if (!item || item.href === "/overview") notFound();
  if (item.href === "/virtual-office") return <VirtualOfficePage />;
  return <SectionLanding item={item} />;
}
