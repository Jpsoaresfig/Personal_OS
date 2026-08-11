"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { formatDate } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import {
  createTrip,
  deleteTrip,
  createTripItem,
  deleteTripItem,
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

  const refresh = () => router.refresh();
  const deleteTripRun = useAction(deleteTrip, { onSuccess: refresh, successMessage: "Viagem excluída" });
  const deleteItemRun = useAction(deleteTripItem, { onSuccess: refresh, successMessage: "Item excluído" });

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
          const totalCost = items.reduce((sum, item) => sum + Number(item.cost ?? 0), 0);
          const days = Math.max(
            1,
            Math.round(
              (new Date(`${trip.end_date}T00:00:00`).getTime() -
                new Date(`${trip.start_date}T00:00:00`).getTime()) /
                (1000 * 60 * 60 * 24)
            ) + 1
          );

          return (
            <Card key={trip.id}>
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle className="text-base">{trip.destination}</CardTitle>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDate(new Date(`${trip.start_date}T00:00:00`), locale)} →{" "}
                    {formatDate(new Date(`${trip.end_date}T00:00:00`), locale)}
                    {" · "}
                    {days} {days === 1 ? "dia" : "dias"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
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
                    onClick={() => deleteTripRun.run(trip.id)}
                  >
                    <Trash2Icon />
                    <span className="sr-only">Excluir viagem</span>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline">{trip.status}</Badge>
                  {trip.budget && (
                    <Badge variant="secondary">
                      Orçamento: {Number(trip.budget).toFixed(0)} {trip.currency}
                    </Badge>
                  )}
                  {totalCost > 0 && (
                    <Badge variant="secondary">
                      Gastos: {totalCost.toFixed(0)} {trip.currency}
                    </Badge>
                  )}
                </div>

                {items.length === 0 && (
                  <p className="text-sm text-muted-foreground">Nenhum item adicionado.</p>
                )}
                {items.slice(0, 5).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 rounded-lg border bg-card px-2.5 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {TRIP_TYPE_LABELS[item.type]}
                        {item.details ? ` · ${item.details}` : ""}
                      </p>
                    </div>
                    {item.cost ? (
                      <span className="shrink-0 text-sm tabular-nums">
                        {Number(item.cost).toFixed(0)} {item.currency}
                      </span>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => deleteItemRun.run(item.id)}
                    >
                      <Trash2Icon />
                      <span className="sr-only">Excluir</span>
                    </Button>
                  </div>
                ))}
                {items.length > 5 && (
                  <p className="text-xs text-muted-foreground">
                    +{items.length - 5} mais itens
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <TripDialog open={tripDialog} onOpenChange={setTripDialog} />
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
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useT();
  const router = useRouter();
  const [destination, setDestination] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState("EUR");
  const [notes, setNotes] = useState("");

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const run = useAction(createTrip, { onSuccess: close, successMessage: "Viagem criada" });

  const submit = () => {
    if (!destination.trim() || !startDate || !endDate) return;
    run.run({
      destination,
      start_date: startDate,
      end_date: endDate,
      budget: budget ? Number(budget) : null,
      currency,
      notes: notes || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova viagem</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Destino</Label>
            <Input autoFocus value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Madrid" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Ida</Label>
              <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Volta</Label>
              <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Orçamento</Label>
              <Input type="number" min={0} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="500" />
            </div>
            <div className="space-y-2">
              <Label>Moeda</Label>
              <Input value={currency} onChange={(e) => setCurrency(e.target.value)} placeholder="EUR" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>{t.common.notes}</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button onClick={submit} disabled={run.pending || !destination.trim() || !startDate || !endDate}>
            {run.pending && <Loader2Icon className="animate-spin" />}
            {t.common.create}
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
      <DialogContent>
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
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Custo</Label>
              <Input type="number" min={0} value={cost} onChange={(e) => setCost(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Moeda</Label>
              <Input value={currency} onChange={(e) => setCurrency(e.target.value)} />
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