"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAction } from "@/hooks/use-action";
import { updateProfile, updatePreferences } from "@/features/settings/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2Icon } from "lucide-react";
import { CURRENCIES } from "@/lib/currency";
import type { Profile, UserPreferences } from "@/types/database";

const TIMEZONES = [
  "America/Sao_Paulo",
  "Europe/Madrid",
  "Europe/Lisbon",
  "Europe/London",
  "America/New_York",
  "Europe/Paris",
  "Europe/Berlin",
];

export function SettingsView({
  profile,
  preferences,
}: {
  profile: Profile | null;
  preferences: UserPreferences | null;
}) {
  const router = useRouter();

  const [firstName, setFirstName] = useState(profile?.first_name ?? "");
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [city, setCity] = useState(profile?.city ?? "");
  const [university, setUniversity] = useState(profile?.university ?? "");
  const [course, setCourse] = useState(profile?.course ?? "");
  const [currency, setCurrency] = useState(profile?.currency ?? "EUR");
  const [timezone, setTimezone] = useState(profile?.timezone ?? "Europe/Madrid");

  const [aiProactive, setAiProactive] = useState(preferences?.ai_proactive ?? true);
  const [aiSuggestions, setAiSuggestions] = useState(preferences?.ai_suggestions ?? true);
  const [financialAlerts, setFinancialAlerts] = useState(preferences?.financial_alerts ?? true);
  const [academicAlerts, setAcademicAlerts] = useState(preferences?.academic_alerts ?? true);
  const [weeklyGoal, setWeeklyGoal] = useState(String(preferences?.weekly_goal_minutes ?? 420));
  const [enabledModules, setEnabledModules] = useState<string[]>(
    preferences?.enabled_modules ?? ["shopping", "trips", "studies"]
  );

  const toggleModule = (m: string) => {
    setEnabledModules((prev) =>
      prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]
    );
  };

  const refresh = () => router.refresh();
  const profileRun = useAction(updateProfile, { onSuccess: refresh, successMessage: "Perfil atualizado" });
  const prefsRun = useAction(updatePreferences, { onSuccess: refresh, successMessage: "Preferências salvas" });

  const saveProfile = () => {
    profileRun.run({
      firstName,
      fullName,
      city: city || null,
      university: university || null,
      course: course || null,
      currency,
      timezone,
    });
  };

  const savePrefs = () => {
    prefsRun.run({
      aiProactive,
      aiSuggestions,
      financialAlerts,
      academicAlerts,
      weeklyGoalMinutes: Number(weeklyGoal) || 420,
      enabledModules,
    });
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Perfil</CardTitle>
          <CardDescription>Suas informações pessoais</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Nome</Label>
              <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Nome completo</Label>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Cidade</Label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Madrid" />
            </div>
            <div className="space-y-2">
              <Label>Universidade</Label>
              <Input value={university} onChange={(e) => setUniversity(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Curso</Label>
              <Input value={course} onChange={(e) => setCourse(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Moeda</Label>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Ao salvar, seus saldos e valores serão convertidos automaticamente
                  para a nova moeda usando a taxa de câmbio atual.
                </p>
              </div>
              <div className="space-y-2">
                <Label>Fuso</Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz.replace("_", " ").split("/")[1]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <Button onClick={saveProfile} disabled={profileRun.pending}>
            {profileRun.pending && <Loader2Icon className="animate-spin" />}
            Salvar perfil
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Preferências da IA</CardTitle>
          <CardDescription>Controle o comportamento do assistente</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">IA proativa</p>
              <p className="text-xs text-muted-foreground">A IA sugere ações sem ser solicitada</p>
            </div>
            <Switch checked={aiProactive} onCheckedChange={setAiProactive} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Sugestões</p>
              <p className="text-xs text-muted-foreground">Mostrar sugestões no chat</p>
            </div>
            <Switch checked={aiSuggestions} onCheckedChange={setAiSuggestions} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Alertas financeiros</p>
              <p className="text-xs text-muted-foreground">Notificar sobre gastos e contas</p>
            </div>
            <Switch checked={financialAlerts} onCheckedChange={setFinancialAlerts} />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Alertas acadêmicos</p>
              <p className="text-xs text-muted-foreground">Notificar sobre provas e trabalhos</p>
            </div>
            <Switch checked={academicAlerts} onCheckedChange={setAcademicAlerts} />
          </div>
          <div className="space-y-2">
            <Label>Meta semanal de estudo (minutos)</Label>
            <Input
              type="number"
              min={0}
              value={weeklyGoal}
              onChange={(e) => setWeeklyGoal(e.target.value)}
            />
          </div>
          <div className="border-t pt-4">
            <p className="text-sm font-medium">Módulos visíveis</p>
            <p className="text-xs text-muted-foreground">
              Escolha quais áreas aparecem na navegação
            </p>
            <div className="mt-3 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Estudos</p>
                <Switch
                  checked={enabledModules.includes("studies")}
                  onCheckedChange={() => toggleModule("studies")}
                />
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Compras</p>
                <Switch
                  checked={enabledModules.includes("shopping")}
                  onCheckedChange={() => toggleModule("shopping")}
                />
              </div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">Viagens</p>
                <Switch
                  checked={enabledModules.includes("trips")}
                  onCheckedChange={() => toggleModule("trips")}
                />
              </div>
            </div>
          </div>
          <Button onClick={savePrefs} disabled={prefsRun.pending}>
            {prefsRun.pending && <Loader2Icon className="animate-spin" />}
            Salvar preferências
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}