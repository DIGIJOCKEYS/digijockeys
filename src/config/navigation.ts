import {
  Activity,
  AudioLines,
  BarChart3,
  Bell,
  Bot,
  CalendarClock,
  ChartNoAxesCombined,
  ClipboardList,
  FileClock,
  FolderTree,
  Inbox,
  LayoutDashboard,
  Megaphone,
  Server,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  group: string;
};

export type NavigationGroup = {
  label: string;
  href?: string; // for top-level non-dropdown
  icon?: LucideIcon; // icon for the group trigger when it has children
  items: NavigationItem[];
};

export const primaryNavigation: NavigationGroup[] = [
  {
    label: "Workspace",
    items: [
      { label: "Overview", href: "/overview", icon: LayoutDashboard, group: "Workspace" },
      { label: "Office", href: "/virtual-office", icon: AudioLines, group: "Workspace" },
      { label: "Agents", href: "/agents", icon: Bot, group: "Workspace" },
    ],
  },
  {
    label: "Finance",
    icon: Wallet,
    items: [
      { label: "Overview", href: "/finance/overview", icon: BarChart3, group: "Finance" },
      { label: "History", href: "/finance/history", icon: FileClock, group: "Finance" },
    ],
  },
  {
    label: "Marketing",
    icon: Megaphone,
    items: [
      { label: "Overview", href: "/marketing/overview", icon: TrendingUp, group: "Marketing" },
      { label: "Task Board", href: "/marketing/tasks", icon: ClipboardList, group: "Marketing" },
      { label: "Calendar", href: "/marketing/calendar", icon: CalendarClock, group: "Marketing" },
      { label: "Folders", href: "/marketing/folders", icon: FolderTree, group: "Marketing" },
      { label: "Inbox", href: "/marketing/inbox", icon: Inbox, group: "Marketing" },
    ],
  },
  {
    label: "System",
    icon: Server,
    items: [
      { label: "Overview", href: "/system/overview", icon: Activity, group: "System" },
      { label: "Activity", href: "/system/activity", icon: Activity, group: "System" },
      { label: "Memory", href: "/system/memory", icon: ChartNoAxesCombined, group: "System" },
      { label: "Folders", href: "/system/folders", icon: FolderTree, group: "System" },
      { label: "Logs", href: "/system/logs", icon: FileClock, group: "System" },
      { label: "Usage", href: "/system/usage", icon: ChartNoAxesCombined, group: "System" },
    ],
  },
];

export const notificationNavItem: NavigationItem = {
  label: "Notifications",
  href: "/notifications",
  icon: Bell,
  group: "Workspace",
};

export function getNavigationItem(path: string): NavigationItem | undefined {
  for (const group of primaryNavigation) {
    const item = group.items.find(
      (i) => i.href === path || (i.href !== "/overview" && path.startsWith(i.href + "/")),
    );
    if (item) return item;
  }
  if (path === "/notifications") return notificationNavItem;
  return undefined;
}

/** Flat list of all items for virtual-office page. */
export function allNavigationItems(): NavigationItem[] {
  return primaryNavigation.flatMap((g) => g.items);
}

export const legacySectionAliases: Record<string, string> = {
  "/schedules": "/marketing/calendar",
  "/usage-costs": "/system/usage",
  "/memory-files": "/system/memory",
  "/office": "/virtual-office",
  "/calendar": "/marketing/calendar",
  "/tasks": "/marketing/tasks",
  "/inbox": "/marketing/inbox",
  "/folders": "/marketing/folders",
  "/activity": "/system/activity",
  "/memory": "/system/memory",
  "/logs": "/system/logs",
  "/usage": "/system/usage",
  "/finance": "/finance/overview",
  "/settings": "/overview",
};
