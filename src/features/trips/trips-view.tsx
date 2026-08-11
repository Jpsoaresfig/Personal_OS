"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import {
  createTrip,
  updateTrip,
  deleteTrip,
  createTripItem,
  deleteTripItem,
  updateTripStatus,
} from "@/features/trips/actions";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  PlusIcon,
  Trash2Icon,
  PlaneIcon,
  Loader2Icon,
  HotelIcon,
  TicketIcon,
  CalendarCheckIcon,
  FileTextIcon,
  MoreHorizontalIcon,
  PlayIcon,
  CheckIcon,
  WalletIcon,
  PencilIcon,
} from "lucide-react";
import type { Trip, TripItem, TripItemType } from "@/types/database";
import type { SupportedLocale } from "@/lib/i18n/config";

const TRIP_TYPE_LABELS: Record<TripItemType, string> = {
  flight: "Voo",
  hotel: "Hotel",
  activity: "Atividade",
  reservation: "Reserva",
  document: "Documento",
  other: "Outro",
};

const TRIP_STATUS_LABELS: Record<Trip["status"], string> = {
  planned: "Planejada",
  ongoing: "Em andamento",
  completed: "Concluída",
  cancelled: "Cancelada",
};

const TRIP_TYPE_ICONS: Record<TripItemType, typeof PlaneIcon> = {
  flight: PlaneIcon,
  hotel: HotelIcon,
  activity: TicketIcon,
  reservation: CalendarCheckIcon,
  document: FileTextIcon,
  other: MoreHorizontalIcon,
};

export function TripsView({
  trips,
  tripItems,
  locale,
}: {
  trips: Trip[];
  tripItems: TripItem[];
  locale: SupportedLocale;
}) {
  const router = useRouter();

  const [tripDialog, setTripDialog] = useState(false);
  const [itemDialog, setItemDialog] = useState<{ open: boolean; tripId: string }>({
    open: false,
    tripId: "",
  });
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);

  const refresh = () => router.refresh();
  const deleteTripRun = useAction(deleteTrip, { onSuccess: refresh, successMessage: "Viagem excluída" });
  const deleteItemRun = useAction(deleteTripItem, { onSuccess: refresh, successMessage: "Item excluído" });
  const statusRun = useAction(updateTripStatus, { onSuccess: refresh });

  const now = new Date();

  const itemsByTrip = (tripId: string) =>
    tripItems.filter((item) => item.trip_id === tripId);

  const sortedTrips = [...trips].sort((a, b) => a.start_date.localeCompare(b.start_date));

  return (
    <div>
      <div className="mb-4">
        <Button onClick={() => setTripDialog(true)}>
          <PlusIcon />
          Nova viagem
        </Button>
      </div>

      {sortedTrips.length === 0 && (
        <div className="rounded-lg border border-dashed py-12 text-center">
          <PlaneIcon className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">
            Nenhuma viagem planejada. Que tal planejar a próxima?
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sortedTrips.map((trip) => {
          const items = itemsByTrip(trip.id);
          const spent = items.reduce((sum, item) => sum + Number(item.cost ?? 0), 0);
          const budget = trip.budget != null ? Number(trip.budget) : null;
          const hasBudget = budget != null && budget > 0;
          const remaining = hasBudget ? Math.max(0, budget - spent) : 0;
          const pct = hasBudget ? Math.min(100, (spent / budget) * 100) : 0;
          const overBudget = hasBudget && spent > budget;
          const days = Math.max(
            1,
            Math.round(
              (new Date(`${trip.end_date}T00:00:00`).getTime() -
                new Date(`${trip.start_date}T00:00:00`).getTime()) /
                (1000 * 60 * 60 * 24)
            ) + 1
          );
          const tripStart = new Date(`${trip.start_date}T00:00:00`);
          const tripEnd = new Date(`${trip.end_date}T00:00:00`);
          const isDateOngoing =
            now.getTime() >= tripStart.getTime() && now.getTime() <= tripEnd.getTime();
          const isDateDone = now.getTime() > tripEnd.getTime();
          const effectiveStatus: Trip["status"] =
            trip.status === "cancelled"
              ? "cancelled"
              : trip.status === "completed"
                ? "completed"
                : isDateDone
                  ? "completed"
                  : isDateOngoing
                    ? "ongoing"
                    : trip.status;
          let allowance = hasBudget ? remaining / days : 0;
          if (hasBudget && effectiveStatus === "ongoing") {
            const daysLeft = Math.max(
              1,
              Math.round(
                (new Date(`${trip.end_date}T00:00:00`).getTime() - now.getTime()) /
                  (1000 * 60 * 60 * 24)
              ) + 1
            );
            allowance = remaining / daysLeft;
          }
          const itinerary = [...items].sort((a, b) =>
            (a.at_time ?? "9999-12-31").localeCompare(b.at_time ?? "9999-12-31")
          );

          return (
            <Card key={trip.id} className="flex flex-col">
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div className="min-w-0">
                  <CardTitle className="text-base">{trip.destination}</CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDate(new Date(`${trip.start_date}T00:00:00`), locale)}
                    {trip.departure_time ? ` · ${trip.departure_time.slice(0, 5)}` : ""}
                    {" → "}
                    {formatDate(new Date(`${trip.end_date}T00:00:00`), locale)}
                    {trip.return_time ? ` · ${trip.return_time.slice(0, 5)}` : ""}
                    {" · "}
                    {days} {days === 1 ? "dia" : "dias"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setItemDialog({ open: true, tripId: trip.id })}
                  >
                    <PlusIcon />
                    <span className="sr-only">Adicionar item</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setEditingTrip(trip)}
                  >
                    <PencilIcon />
                    <span className="sr-only">Editar viagem</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => deleteTripRun.run(trip.id)}
                  >
                    <Trash2Icon />
                    <span className="sr-only">Excluir viagem</span>
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={effectiveStatus === "ongoing" ? "default" : "outline"}>
                    {TRIP_STATUS_LABELS[effectiveStatus]}
                  </Badge>
                  {effectiveStatus === "planned" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 text-xs"
                      onClick={() => statusRun.run(trip.id, "ongoing")}
                    >
                      <PlayIcon className="size-3" />
                      Começar viagem
                    </Button>
                  )}
                  {effectiveStatus === "ongoing" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 text-xs"
                      onClick={() => statusRun.run(trip.id, "completed")}
                    >
                      <CheckIcon className="size-3" />
                      Concluir
                    </Button>
                  )}
                  {effectiveStatus === "completed" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-6 px-2 text-xs"
                      onClick={() => statusRun.run(trip.id, "ongoing")}
                    >
                      Reabrir
                    </Button>
                  )}
                </div>

                <div className="rounded-xl border bg-muted/40 p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <WalletIcon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        Banco da viagem
                      </p>
                      {hasBudget ? (
                        <p className="font-heading text-xl font-semibold tracking-tight">
                          {formatCurrency(remaining, trip.currency, locale)}
                          <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                            de {formatCurrency(budget, trip.currency, locale)}
                          </span>
                        </p>
                      ) : (
                        <p className="text-sm text-muted-foreground">Sem orçamento definido</p>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                        {hasBudget ? "por dia" : "gastos"}
                      </p>
                      <p
                        className={cn(
                          "font-semibold tabular-nums",
                          hasBudget && overBudget && "text-destructive"
                        )}
                      >
                        {formatCurrency(hasBudget ? allowance : spent, trip.currency, locale)}
                      </p>
                    </div>
                  </div>

                  {hasBudget && (
                    <>
                      <div className="mt-3 h-2 overflow-hidden rounded-full bg-border">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            overBudget
                              ? "bg-destructive"
                              : pct > 70
                                ? "bg-amber-500"
                                : "bg-emerald-500"
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>{formatCurrency(spent, trip.currency, locale)} gastos</span>
                        <span className="font-medium">{Math.round(pct)}% usado</span>
                      </div>
                    </>
                  )}

                  {!hasBudget && (
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      Defina um orçamento para ver o saldo e o limite por dia.
                    </p>
                  )}

                  <div className="mt-2.5 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() => setItemDialog({ open: true, tripId: trip.id })}
                    >
                      <PlusIcon />
                      Registrar gasto
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingTrip(trip)}>
                      <PencilIcon />
                      {hasBudget ? "Editar" : "Definir"}
                    </Button>
                  </div>
                </div>

                {items.length === 0 && (
                  <p className="text-sm text-muted-foreground">Nenhum item adicionado.</p>
                )}

                {items.length > 0 && (
                  <div className="mt-auto">
                    <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      Roteiro
                    </p>
                    <div className="space-y-1.5">
                      {itinerary.slice(0, 6).map((item) => {
                        const ItemIcon = TRIP_TYPE_ICONS[item.type];
                        return (
                          <div
                            key={item.id}
                            className="flex items-center gap-2.5 rounded-lg border bg-card px-2.5 py-2"
                          >
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                              <ItemIcon className="size-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">{item.title}</p>
                              <p className="truncate text-xs text-muted-foreground">
                                {item.at_time
                                  ? formatDateTime(new Date(item.at_time), locale)
                                  : TRIP_TYPE_LABELS[item.type]}
                                {item.details ? ` · ${item.details}` : ""}
                              </p>
                            </div>
                            {item.cost != null && (
                              <span className="shrink-0 text-sm tabular-nums">
                                {formatCurrency(Number(item.cost), item.currency, locale)}
                              </span>
                            )}
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => deleteItemRun.run(item.id)}
                            >
                              <Trash2Icon />
                              <span className="sr-only">Excluir</span>
                            </Button>
                          </div>
                        );
                      })}
                      {items.length > 6 && (
                        <p className="text-xs text-muted-foreground">
                          +{items.length - 6} mais itens
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <TripDialog open={tripDialog} onOpenChange={setTripDialog} />
      <TripDialog
        open={editingTrip !== null}
        onOpenChange={(open) => {
          if (!open) setEditingTrip(null);
        }}
        trip={editingTrip}
      />
      <TripItemDialog
        open={itemDialog.open}
        onOpenChange={(open) => setItemDialog((prev) => ({ ...prev, open }))}
        tripId={itemDialog.tripId}
      />
    </div>
  );
}

function TripDialog({
  open,
  onOpenChange,
  trip,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip?: Trip | null;
}) {
  const t = useT();
  const router = useRouter();
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [departureTime, setDepartureTime] = useState("");
  const [endDate, setEndDate] = useState("");
  const [returnTime, setReturnTime] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [notes, setNotes] = useState("");

  const syncKey = open ? (trip?.id ?? "new") : "closed";
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (open) {
      setDestination(trip?.destination ?? "");
      setStartDate(trip?.start_date ?? "");
      setDepartureTime(trip?.departure_time ?? "");
      setEndDate(trip?.end_date ?? "");
      setReturnTime(trip?.return_time ?? "");
      setBudget(trip?.budget != null ? String(trip.budget) : "");
      setCurrency(trip?.currency ?? "EUR");
      setNotes(trip?.notes ?? "");
    }
  }

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const createRun = useAction(createTrip, { onSuccess: close, successMessage: "Viagem criada" });
  const updateRun = useAction(updateTrip, { onSuccess: close, successMessage: "Viagem atualizada" });

  const datesInvalid = !!startDate && !!endDate && endDate < startDate;

  const pending = createRun.pending || updateRun.pending;

  const submit = () => {
    if (!destination.trim() || !startDate || !endDate || datesInvalid) return;
    const input = {
      destination,
      start_date: startDate,
      end_date: endDate,
      departure_time: departureTime || null,
      return_time: returnTime || null,
      budget: budget ? Number(budget) : null,
      currency,
      notes: notes || null,
    };
    if (trip) updateRun.run(trip.id, input);
    else createRun.run(input);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{trip ? "Editar viagem" : "Nova viagem"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Destino</Label>
            <Input autoFocus value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Madrid" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Ida</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <Input type="time" value={departureTime} onChange={(e) => setDepartureTime(e.target.value)} aria-label="Hora de ida" />
            </div>
            <div className="space-y-2">
              <Label>Volta</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              <Input type="time" value={returnTime} onChange={(e) => setReturnTime(e.target.value)} aria-label="Hora de volta" />
            </div>
          </div>
          {datesInvalid && (
            <p className="text-xs font-medium text-destructive">
              A data de volta deve ser depois da data de ida.
            </p>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Orçamento</Label>
              <Input type="number" inputMode="decimal" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="500" />
            </div>
            <div className="space-y-2">
              <Label>Moeda</Label>
              <Input value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="EUR" maxLength={5} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t.common.notes}</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button onClick={submit} disabled={pending || !destination.trim() || !startDate || !endDate || datesInvalid}>
            {pending && <Loader2Icon className="animate-spin" />}
            {trip ? t.common.save : t.common.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function TripItemDialog({
  open,
  onOpenChange,
  tripId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tripId: string;
}) {
  const t = useT();
  const router = useRouter();
  const [type, setType] = useState<TripItemType>("other");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [cost, setCost] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [atTime, setAtTime] = useState("");

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const run = useAction(createTripItem, { onSuccess: close, successMessage: "Item adicionado" });

  const submit = () => {
    if (!title.trim() || !tripId) return;
    run.run({
      trip_id: tripId,
      type,
      title,
      details: details || null,
      cost: cost ? Number(cost) : null,
      currency,
      at_time: atTime || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Adicionar item à viagem</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Tipo</Label>
            <Select value={type} onValueChange={(v) => setType(v as TripItemType)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(TRIP_TYPE_LABELS) as TripItemType[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {TRIP_TYPE_LABELS[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t.common.title}</Label>
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Voo Madrid" />
          </div>
          <div className="space-y-2">
            <Label>Detalhes</Label>
            <Input value={details} onChange={(e) => setDetails(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Custo</Label>
              <Input type="number" inputMode="decimal" min={0} value={cost} onChange={(e) => setCost(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Moeda</Label>
              <Input value={currency} onChange={(e) => setCurrency(e.target.value)} maxLength={5} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Data/hora</Label>
            <Input type="datetime-local" value={atTime} onChange={(e) => setAtTime(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button onClick={submit} disabled={run.pending || !title.trim()}>
            {run.pending && <Loader2Icon className="animate-spin" />}
            {t.common.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}