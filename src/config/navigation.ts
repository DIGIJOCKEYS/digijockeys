import {
  Activity,
  AudioLines,
  Bot,
  CalendarClock,
  ChartNoAxesCombined,
  ClipboardList,
  FileClock,
  FolderTree,
  LayoutDashboard,
  Settings2,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

export type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  group: "Workspace" | "Operations" | "System";
};

/**
 * Navigation follows the reference office's menu: Office first, then the agent
 * and operations pages, then settings. Labels are the reference's wording
 * ("Task Board", "Calendar", "Usage") rather than the earlier internal names,
 * because those are what the operators are used to reading.
 */
export const primaryNavigation = [
  { label: "Overview", href: "/overview", icon: LayoutDashboard, group: "Workspace" },
  { label: "Office", href: "/virtual-office", icon: AudioLines, group: "Workspace" },
  { label: "Agents", href: "/agents", icon: Bot, group: "Workspace" },
  { label: "Task Board", href: "/tasks", icon: ClipboardList, group: "Operations" },
  { label: "Calendar", href: "/calendar", icon: CalendarClock, group: "Operations" },
  { label: "Activity", href: "/activity", icon: Activity, group: "Operations" },
  { label: "Memory", href: "/memory", icon: Sparkles, group: "Operations" },
  { label: "Folders", href: "/folders", icon: FolderTree, group: "Operations" },
  { label: "Logs", href: "/logs", icon: FileClock, group: "Operations" },
  { label: "Usage", href: "/usage", icon: ChartNoAxesCombined, group: "Operations" },
  { label: "Settings", href: "/settings", icon: Settings2, group: "System" },
] satisfies NavigationItem[];

export const navigationGroups = ["Workspace", "Operations", "System"] as const;

export function getNavigationItem(path: string) {
  return primaryNavigation.find((item) => item.href === path);
}

/** Kept for the catch-all section page, which still renders a landing page. */
export const legacySectionAliases: Record<string, string> = {
  "/schedules": "/calendar",
  "/usage-costs": "/usage",
  "/memory-files": "/memory",
  "/office": "/virtual-office",
};
