"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Route } from "next";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { filterNavByModules, mainNav } from "@/features/shell/nav";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LayoutDashboardIcon, CalendarIcon, ListTodoIcon, SparklesIcon, MoreHorizontalIcon } from "lucide-react";

export function BottomNav({ enabledModules }: { enabledModules: string[] }) {
  const t = useT();
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);

  const moreItems = filterNavByModules(mainNav, enabledModules).filter(
    (item) => item.href !== "/ai"
  );

  const primaryItems: Array<{
    href: Route;
    labelKey: "dashboard" | "calendar" | "tasks";
    icon: typeof LayoutDashboardIcon;
  }> = [
    { href: "/dashboard", labelKey: "dashboard", icon: LayoutDashboardIcon },
    { href: "/calendar", labelKey: "calendar", icon: CalendarIcon },
    { href: "/tasks", labelKey: "tasks", icon: ListTodoIcon },
  ];

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const isAiActive = pathname === "/ai" || pathname.startsWith("/ai/");

  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/80 backdrop-blur-md lg:hidden">
        <div className="grid h-16 grid-cols-5">
          {primaryItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 text-[10px] font-medium",
                isActive(item.href)
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
            >
              <item.icon className="size-5" />
              {t.nav[item.labelKey]}
            </Link>
          ))}

          <Link
            href="/ai"
            className="relative flex flex-col items-center justify-center"
          >
            <span
              className={cn(
                "brand-gradient absolute -top-5 flex size-12 items-center justify-center rounded-full text-primary-foreground shadow-lg ring-4 ring-background transition-transform",
                isAiActive && "scale-105"
              )}
            >
              <SparklesIcon className="size-5 text-white" />
            </span>
            <span
              className={cn(
                "mt-6 text-[10px] font-medium",
                isAiActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              {t.nav.ai}
            </span>
          </Link>

          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger
              render={
                <button className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground">
                  <MoreHorizontalIcon className="size-5" />
                  {t.common.more}
                </button>
              }
            />
            <SheetContent side="bottom" className="pb-8">
              <SheetHeader className="mb-2">
                <SheetTitle>{t.brand.name}</SheetTitle>
              </SheetHeader>
              <div className="grid grid-cols-3 gap-2">
                {moreItems.map((item) => {
                    const active = isActive(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMoreOpen(false)}
                        className={cn(
                          "flex flex-col items-center gap-2 rounded-xl border bg-card px-2 py-4 text-xs font-medium",
                          active ? "border-primary/30 text-primary" : "text-muted-foreground"
                        )}
                      >
                        <item.icon className="size-5" />
                        {t.nav[item.labelKey]}
                      </Link>
                    );
                  })}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </>
  );
}
