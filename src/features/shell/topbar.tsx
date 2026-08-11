"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { mainNav } from "@/features/shell/nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/features/shell/notification-bell";
import { BrandMark } from "@/components/brand-logo";
import { SearchIcon } from "lucide-react";

export function Topbar({
  onOpenCommand,
}: {
  onOpenCommand: () => void;
}) {
  const t = useT();
  const pathname = usePathname();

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
      </div>
    </header>
  );
}
