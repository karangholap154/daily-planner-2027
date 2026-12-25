import {
  Activity,
  BookOpen,
  Briefcase,
  CalendarDays,
  ChartColumn,
  CheckSquare,
  LayoutDashboard,
  NotebookPen,
  Repeat,
  Settings,
  Target,
  Wallet,
} from "lucide-react";
import type { NavItem } from "@/lib/constants";

export function NavIcon({
  name,
  className = "h-[18px] w-[18px] shrink-0",
}: {
  name: NavItem["icon"];
  className?: string;
}) {
  switch (name) {
    case "layout-dashboard":
      return <LayoutDashboard className={className} strokeWidth={1.8} aria-hidden="true" />;
    case "calendar-days":
      return <CalendarDays className={className} strokeWidth={1.8} aria-hidden="true" />;
    case "check-square":
      return <CheckSquare className={className} strokeWidth={1.8} aria-hidden="true" />;
    case "repeat":
      return <Repeat className={className} strokeWidth={1.8} aria-hidden="true" />;
    case "target":
      return <Target className={className} strokeWidth={1.8} aria-hidden="true" />;
    case "wallet":
      return <Wallet className={className} strokeWidth={1.8} aria-hidden="true" />;
    case "briefcase":
      return <Briefcase className={className} strokeWidth={1.8} aria-hidden="true" />;
    case "book-open":
      return <BookOpen className={className} strokeWidth={1.8} aria-hidden="true" />;
    case "activity":
      return <Activity className={className} strokeWidth={1.8} aria-hidden="true" />;
    case "notebook-pen":
      return <NotebookPen className={className} strokeWidth={1.8} aria-hidden="true" />;
    case "chart-column":
      return <ChartColumn className={className} strokeWidth={1.8} aria-hidden="true" />;
    case "settings":
      return <Settings className={className} strokeWidth={1.8} aria-hidden="true" />;
  }
}
