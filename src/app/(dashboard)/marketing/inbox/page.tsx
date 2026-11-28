import type { Metadata } from "next";
import { InboxPage } from "@/components/mission-control/inbox-page";

export const metadata: Metadata = { title: "Marketing Inbox" };
export default function MarketingInboxRoute() {
  return <InboxPage />;
}
