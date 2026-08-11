"use client";

import { useEffect, useState } from "react";

import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BellIcon, CheckCheckIcon } from "lucide-react";
import type { Notification } from "@/types/database";

type NotificationRow = Pick<
  Notification,
  "id" | "type" | "title" | "body" | "link" | "read_at" | "created_at"
>;

export function NotificationBell() {
  const t = useT();
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [open, setOpen] = useState(false);

  const unread = notifications.filter((n) => !n.read_at).length;

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    fetch("/api/notifications", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setNotifications(data.notifications ?? []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetch("/api/notifications", { cache: "no-store" })
        .then((r) => r.json())
        .then((data) => setNotifications(data.notifications ?? []))
        .catch(() => {});
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, read_at: new Date().toISOString() }))
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button variant="ghost" size="icon-sm" />}>
        <div className="relative">
          <BellIcon className="size-4" />
          {unread > 0 && (
            <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-semibold text-white">
              {unread}
            </span>
          )}
        </div>
        <span className="sr-only">Notifications</span>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <p className="text-sm font-medium">Notifications</p>
          {unread > 0 && (
            <button
              onClick={markAllRead}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <CheckCheckIcon className="size-3.5" />
              {t.notifications.markAllRead}
            </button>
          )}
        </div>
        <ScrollArea className="h-80">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <BellIcon className="size-6 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">
                {t.notifications.empty}
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`px-4 py-3 ${n.read_at ? "" : "bg-muted/40"}`}
                >
                  <p className="text-sm font-medium">{n.title}</p>
                  {n.body && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {n.body}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
