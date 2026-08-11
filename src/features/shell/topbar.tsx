"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Route } from "next";

import { useT } from "@/lib/i18n/client";
import { mainNav } from "@/features/shell/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/features/shell/notification-bell";
import { BrandMark } from "@/components/brand-logo";
import { SearchIcon, SettingsIcon, LogOutIcon } from "lucide-react";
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
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import type { Profile } from "@/types/database";

export function Topbar({
  onOpenCommand,
  profile,
}: {
  onOpenCommand: () => void;
  profile: Profile | null;
}) {
  const t = useT();
  const pathname = usePathname();
  const router = useRouter();

  const current =
    mainNav.find(
      (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? null;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-background/70 px-4 backdrop-blur-md lg:px-6">
      <div className="flex items-center gap-3">
        <Link href="/dashboard" className="lg:hidden">
          <BrandMark size={30} />
        </Link>
        <div>
          <h1 className="font-heading text-base font-semibold tracking-tight">
            {current ? (t.nav[current.labelKey] as string) : t.brand.name}
          </h1>
          <p className="hidden text-xs text-muted-foreground sm:block">
            {t.brand.tagline}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          onClick={onOpenCommand}
          className="hidden items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted sm:flex lg:w-64 lg:justify-between"
        >
          <span className="flex items-center gap-2">
            <SearchIcon className="size-4" />
            {t.commandPalette.search}
          </span>
          <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
            ⌘K
          </kbd>
        </button>
        <Button variant="ghost" size="icon-sm" className="sm:hidden" onClick={onOpenCommand}>
          <SearchIcon className="size-4" />
        </Button>
        <NotificationBell />
        <div className="hidden lg:block">
          <ThemeToggle />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button className="flex items-center gap-2 rounded-lg p-1 transition-colors hover:bg-muted lg:hidden">
                <Avatar className="size-8">
                  {profile?.avatar_url ? (
                    <AvatarImage src={profile.avatar_url} alt={profile.first_name || "Avatar"} />
                  ) : null}
                  <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                    {(profile?.first_name || "P").slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </button>
            }
          />
          <DropdownMenuContent align="end">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
                <span className="text-sm font-semibold text-foreground">
                  {profile?.full_name || profile?.first_name || "Usuário"}
                </span>
                <span className="truncate font-normal">
                  {profile?.city || profile?.university || "…"}
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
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
    </header>
  );
}
