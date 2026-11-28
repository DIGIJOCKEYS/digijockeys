import type { Metadata } from "next";
import { VpsFoldersPage } from "@/components/business/vps-folders";

export const metadata: Metadata = { title: "VPS Folders" };
export default function SystemFoldersRoute() {
  return <VpsFoldersPage />;
}
