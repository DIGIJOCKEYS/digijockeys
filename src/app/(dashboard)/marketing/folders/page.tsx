import type { Metadata } from "next";
import { FoldersPage } from "@/components/mission-control/folders-page";

export const metadata: Metadata = { title: "Marketing Folders" };
export default function MarketingFoldersRoute() {
  return <FoldersPage />;
}
