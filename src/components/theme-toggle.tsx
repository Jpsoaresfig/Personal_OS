"use client";

import { useTheme } from "next-themes";

import { useMounted } from "@/hooks/use-mounted";
import { useT } from "@/lib/i18n/client";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { CheckIcon, MonitorIcon, MoonIcon, SunIcon } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const t = useT();
  const mounted = useMounted();

  const options = [
    { value: "light", label: t.theme.light, icon: SunIcon },
    { value: "dark", label: t.theme.dark, icon: MoonIcon },
    { value: "system", label: t.theme.system, icon: MonitorIcon },
  ] as const;

  const CurrentIcon =
    options.find((o) => o.value === (mounted ? theme : "system"))?.icon ?? SunIcon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" />}>
        <CurrentIcon className="size-4" />
        <span className="sr-only">{t.theme.label}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onSelect={() => setTheme(option.value)}
          >
            <option.icon />
            {option.label}
            {mounted && theme === option.value && (
              <CheckIcon className="ml-auto" />
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
