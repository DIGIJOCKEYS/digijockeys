import type { Metadata } from "next";
import { VirtualOfficePage } from "@/components/virtual-office/virtual-office-page";
import { workstationPositions } from "@/components/virtual-office/rooms";
import { buildOfficeState } from "@/lib/monitoring/view-model";
import { loadMonitoringView } from "@/lib/monitoring/snapshot";

export const metadata: Metadata = { title: "Virtual Office" };

// Agent presence is live operational state: never prerendered, never cached.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function VirtualOfficeRoute() {
  const view = await loadMonitoringView();
  const bundle = view.status === "ok" && view.result?.ok ? view.result.data : null;

  return (
    <VirtualOfficePage
      office={buildOfficeState(bundle, workstationPositions.length)}
      signedOut={view.status === "signed_out"}
      dataUnavailable={view.status === "unavailable"}
    />
  );
}
