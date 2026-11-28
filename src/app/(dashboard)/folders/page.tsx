import type { Metadata } from "next";
import { FoldersPage } from "@/components/mission-control/folders-page";

export const metadata: Metadata = { title: "Folders" };
export default function FoldersRoute() { return <FoldersPage />; }
