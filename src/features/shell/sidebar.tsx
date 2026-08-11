"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Route } from "next";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { filterNavByModules, mainNav } from "@/features/shell/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { BrandLogo } from "@/components/brand-logo";
import { signOut } from "@/features/auth/actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { LogOutIcon, SettingsIcon, ShieldIcon } from "lucide-react";
import type { Profile } from "@/types/database";

export function Sidebar({
  collapsed,
  profile,
  enabledModules,
  isAdmin = false,
}: {
  collapsed: boolean;
  profile: Profile | null;
  enabledModules: string[];
  isAdmin?: boolean;
}) {
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();

  const items = filterNavByModules(mainNav, enabledModules);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <aside
      className={cn(
        "sticky top-0 hidden h-dvh flex-col border-r bg-sidebar transition-all duration-300 lg:flex",
        collapsed ? "w-16" : "w-60"
      )}
    >
      <div className={cn("flex h-16 items-center border-b", collapsed ? "justify-center px-2" : "px-5")}>
        {collapsed ? (
          <Link href="/dashboard" aria-label={t.brand.name}>
            <BrandLogo showText={false} />
          </Link>
        ) : (
          <Link href="/dashboard">
            <BrandLogo />
          </Link>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                collapsed && "justify-center px-0",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
              title={collapsed ? (t.nav[item.labelKey] as string) : undefined}
            >
              <item.icon
                className={cn(
                  "size-[18px] shrink-0",
                  item.ai && "text-primary"
                )}
              />
              {!collapsed && (
                <span>{t.nav[item.labelKey] as string}</span>
              )}
              {active && !collapsed && (
                <span className="absolute right-2 size-1.5 rounded-full bg-primary" />
              )}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t px-3 py-4">
        <div
          className={cn(
            "flex items-center gap-1",
            collapsed ? "flex-col" : "px-1"
          )}
        >
          <ThemeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted",
                    collapsed && "justify-center px-0"
                  )}
                >
                  <Avatar className="size-7">
                    <AvatarFallback className="bg-primary/10 text-[11px] font-semibold text-primary">
                      {(profile?.first_name || "P").slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  {!collapsed && (
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {profile?.first_name || "Personal OS"}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {profile?.city || profile?.university || "…"}
                      </p>
                    </div>
                  )}
                </button>
              }
            />
            <DropdownMenuContent align="end" side="right" sideOffset={8}>
              <DropdownMenuGroup>
                <DropdownMenuLabel>
                  {profile?.full_name || profile?.first_name || "Usuário"}
                </DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              {isAdmin && (
                <DropdownMenuItem onClick={() => router.push("/admin" as Route)}>
                  <ShieldIcon />
                  Admin
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => router.push("/settings" as Route)}>
                <SettingsIcon />
                {t.nav.settings}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => signOut()} variant="destructive">
                <LogOutIcon />
                {t.settings.signOut}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </aside>
  );
}
