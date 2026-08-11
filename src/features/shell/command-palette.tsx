"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";

import { useT } from "@/lib/i18n/client";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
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
  PlusIcon,
} from "lucide-react";

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useT();
  const router = useRouter();

  const go = (href: Route) => {
    router.push(href);
    onOpenChange(false);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} title={t.brand.name}>
      <CommandInput placeholder={t.commandPalette.placeholder} />
      <CommandList>
        <CommandEmpty>{t.commandPalette.noResults}</CommandEmpty>
        <CommandGroup heading={t.commandPalette.actions}>
          <CommandItem
            onSelect={() => go("/tasks?new=1")}
            keywords={["criar", "task", "tarefa", "new task"]}
          >
            <PlusIcon />
            {t.commandPalette.newTask}
          </CommandItem>
          <CommandItem
            onSelect={() => go("/calendar?new=1")}
            keywords={["criar", "event", "evento", "agendar"]}
          >
            <PlusIcon />
            {t.commandPalette.newEvent}
          </CommandItem>
          <CommandItem
            onSelect={() => go("/finance?new=expense")}
            keywords={["gasto", "despesa", "expense", "registrar"]}
          >
            <PlusIcon />
            {t.commandPalette.newExpense}
          </CommandItem>
          <CommandItem
            onSelect={() => go("/ai")}
            keywords={["assistente", "ia", "perguntar", "ask"]}
          >
            <SparklesIcon />
            {t.commandPalette.openAi}
          </CommandItem>
        </CommandGroup>
        <CommandSeparator />
        <CommandGroup heading={t.commandPalette.navigation}>
          <CommandItem onSelect={() => go("/dashboard")}>
            <LayoutDashboardIcon />
            {t.commandPalette.openDashboard}
          </CommandItem>
          <CommandItem onSelect={() => go("/calendar")}>
            <CalendarIcon />
            {t.commandPalette.openCalendar}
          </CommandItem>
          <CommandItem onSelect={() => go("/tasks")}>
            <ListTodoIcon />
            {t.commandPalette.openTasks}
          </CommandItem>
          <CommandItem onSelect={() => go("/finance")}>
            <WalletIcon />
            {t.commandPalette.openFinance}
          </CommandItem>
          <CommandItem onSelect={() => go("/studies")}>
            <GraduationCapIcon />
            {t.nav.studies}
          </CommandItem>
          <CommandItem onSelect={() => go("/home")}>
            <HomeIcon />
            {t.nav.home}
          </CommandItem>
          <CommandItem onSelect={() => go("/shopping")}>
            <ShoppingCartIcon />
            {t.nav.shopping}
          </CommandItem>
          <CommandItem onSelect={() => go("/trips")}>
            <PlaneIcon />
            {t.nav.trips}
          </CommandItem>
          <CommandItem onSelect={() => go("/notes")}>
            <StickyNoteIcon />
            {t.nav.notes}
          </CommandItem>
          <CommandItem onSelect={() => go("/settings")}>
            <SettingsIcon />
            {t.nav.settings}
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

export function useCommandPalette() {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return { open, setOpen };
}
