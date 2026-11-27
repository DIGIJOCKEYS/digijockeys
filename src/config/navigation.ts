import {
  Activity,
  AudioLines,
  Bot,
  CalendarClock,
  ChartNoAxesCombined,
  ClipboardList,
  FileClock,
  Files,
  LayoutDashboard,
  Settings2,
  type LucideIcon,
} from "lucide-react";

export type NavigationItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  group: "Workspace" | "Operations" | "System";
};

export const primaryNavigation = [
  { label: "Overview", href: "/overview", icon: LayoutDashboard, group: "Workspace" },
  { label: "Virtual Office", href: "/virtual-office", icon: AudioLines, group: "Workspace" },
  { label: "Agents", href: "/agents", icon: Bot, group: "Workspace" },
  { label: "Tasks", href: "/tasks", icon: ClipboardList, group: "Operations" },
  { label: "Schedules", href: "/schedules", icon: CalendarClock, group: "Operations" },
  { label: "Activity", href: "/activity", icon: Activity, group: "Operations" },
  { label: "Memory & Files", href: "/memory-files", icon: Files, group: "Operations" },
  { label: "Logs", href: "/logs", icon: FileClock, group: "Operations" },
  { label: "Usage & Costs", href: "/usage-costs", icon: ChartNoAxesCombined, group: "Operations" },
  { label: "Settings", href: "/settings", icon: Settings2, group: "System" },
] satisfies NavigationItem[];

export const navigationGroups = ["Workspace", "Operations", "System"] as const;

export function getNavigationItem(path: string) {
  return primaryNavigation.find((item) => item.href === path);
}
