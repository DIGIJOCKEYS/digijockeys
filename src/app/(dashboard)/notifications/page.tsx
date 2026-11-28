import type { Metadata } from "next";
import { NotificationsPageView } from "@/components/business/notifications-page-view";

export const metadata: Metadata = { title: "Notifications" };
export const dynamic = "force-dynamic";

export default function NotificationsRoute() {
  return <NotificationsPageView />;
}
