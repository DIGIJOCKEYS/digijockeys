import type { Metadata } from "next";
import { InboxPage } from "@/components/mission-control/inbox-page";

export const metadata: Metadata = { title: "Inbox" };
export default function InboxRoute() { return <InboxPage />; }
