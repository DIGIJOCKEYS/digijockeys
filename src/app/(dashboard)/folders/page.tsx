import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { FoldersPage } from "@/components/mission-control/folders-page";
import { loadMissionControlView } from "@/lib/monitoring/mission-control-view";

export const metadata: Metadata = { title: "Folders" };
export const dynamic = "force-dynamic";

export default async function FoldersRoute() {
  const missionControl = await loadMissionControlView();
  if (missionControl.status === "signed_out") redirect("/login");

  return (
    <FoldersPage
      folders={missionControl.status === "ok" ? (missionControl.folders ?? null) : null}
      collectedAt={
        missionControl.status === "ok" ? (missionControl.collectedAt?.folders ?? null) : null
      }
    />
  );
}
