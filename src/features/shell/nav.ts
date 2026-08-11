import type { Route } from "next";
import {
  LayoutDashboardIcon,
  CalendarIcon,
  ListTodoIcon,
  WalletIcon,
  GraduationCapIcon,
  HomeIcon,
  ShoppingCartIcon,
  PlaneIcon,
  StickyNoteIcon,
  SparklesIcon,
  SettingsIcon,
  type LucideIcon,
} from "lucide-react";

export type UserModule = "shopping" | "trips" | "studies";

export type NavItem = {
  href: Route;
  labelKey: keyof (typeof import("@/lib/i18n/dictionaries/pt-BR"))["pt"]["nav"];
  icon: LucideIcon;
  ai?: boolean;
  module?: UserModule;
};

export const mainNav: NavItem[] = [
  { href: "/dashboard", labelKey: "dashboard", icon: LayoutDashboardIcon },
  { href: "/ai", labelKey: "ai", icon: SparklesIcon, ai: true },
  { href: "/calendar", labelKey: "calendar", icon: CalendarIcon },
  { href: "/tasks", labelKey: "tasks", icon: ListTodoIcon },
  { href: "/finance", labelKey: "finance", icon: WalletIcon },
  { href: "/studies", labelKey: "studies", icon: GraduationCapIcon, module: "studies" },
  { href: "/home", labelKey: "home", icon: HomeIcon },
  { href: "/shopping", labelKey: "shopping", icon: ShoppingCartIcon, module: "shopping" },
  { href: "/trips", labelKey: "trips", icon: PlaneIcon, module: "trips" },
  { href: "/notes", labelKey: "notes", icon: StickyNoteIcon },
];

export const footerNav: NavItem[] = [
  { href: "/settings", labelKey: "settings", icon: SettingsIcon },
];

export function filterNavByModules(
  items: NavItem[],
  enabled: string[]
): NavItem[] {
  return items.filter(
    (item) => !item.module || enabled.includes(item.module)
  );
}
