"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";

import { useIsMobile } from "@/hooks/use-mobile";
import { Sidebar } from "@/features/shell/sidebar";
import { Topbar } from "@/features/shell/topbar";
import { BottomNav } from "@/features/shell/bottom-nav";
import { CommandPalette, useCommandPalette } from "@/features/shell/command-palette";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/database";

export function AppShell({
  profile,
  enabledModules,
  isAdmin = false,
  children,
}: {
  profile: Profile | null;
  enabledModules: string[];
  isAdmin?: boolean;
  children: React.ReactNode;
}) {
  const isMobile = useIsMobile();
  const pathname = usePathname();
  const isAiPage = pathname === "/ai" || pathname.startsWith("/ai/");
  const { open, setOpen } = useCommandPalette();
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("pos:sidebar-collapsed");
    if (stored === "1") {
      const id = requestAnimationFrame(() => setCollapsed(true));
      return () => cancelAnimationFrame(id);
    }
  }, []);

  const toggleSidebar = () => {
    setCollapsed((prev) => {
      localStorage.setItem("pos:sidebar-collapsed", prev ? "0" : "1");
      return !prev;
    });
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        profile={profile}
        enabledModules={enabledModules}
        isAdmin={isAdmin}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenCommand={() => setOpen(true)} profile={profile} />

        <main
          className={cn(
            "min-w-0 flex-1 overflow-y-auto",
            !isMobile && !isAiPage && "px-6 pb-24 pt-6 lg:px-10"
          )}
        >
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className={cn(
              "mx-auto w-full",
              isAiPage && "h-full max-w-none",
              !isAiPage && "max-w-6xl",
              !isAiPage && isMobile && "px-4 pb-24 pt-5"
            )}
          >
            {children}
          </motion.div>
        </main>
      </div>

      <button
        onClick={toggleSidebar}
        aria-label="Toggle sidebar"
        className="fixed bottom-4 right-4 z-40 hidden size-8 items-center justify-center rounded-lg border bg-background text-muted-foreground shadow-sm hover:text-foreground xl:flex"
      >
        <span className="text-xs">{collapsed ? "→" : "←"}</span>
      </button>

      <BottomNav enabledModules={enabledModules} />
      <CommandPalette open={open} onOpenChange={setOpen} />
    </div>
  );
}
