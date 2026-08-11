"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { toDateInputValue } from "@/lib/date";
import { useAction } from "@/hooks/use-action";
import {
  createSubject,
  updateSubject,
  createAssignment,
  updateAssignment,
  createExam,
  createStudySession,
  type SubjectInput,
  type AssignmentInput,
} from "@/features/studies/actions";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
import { Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react";
import { WEEKDAY_LABELS, parseSchedule } from "@/features/studies/schedule";
import type { Assignment, ScheduleSlot, Subject } from "@/types/database";

const COLORS = [
  "#6366f1",
  "#22c55e",
  "#f59e0b",
  "#ec4899",
  "#06b6d4",
  "#ef4444",
  "#8b5cf6",
  "#3b82f6",
];

const STATUS_OPTIONS: { value: Assignment["status"]; label: string }[] = [
  { value: "pending", label: "Pendente" },
  { value: "in_progress", label: "Em andamento" },
  { value: "submitted", label: "Entregue" },
  { value: "graded", label: "Avaliado" },
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Baixa" },
  { value: "medium", label: "Média" },
  { value: "high", label: "Alta" },
  { value: "urgent", label: "Urgente" },
];

export function SubjectDialog({
  open,
  onOpenChange,
  subject,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subject?: Subject | null;
}) {
  const t = useT();
  const router = useRouter();

  const [name, setName] = useState("");
  const [professor, setProfessor] = useState("");
  const [room, setRoom] = useState("");
  const [credits, setCredits] = useState("");
  const [semester, setSemester] = useState("");
  const [color, setColor] = useState(COLORS[0]);
  const [slots, setSlots] = useState<ScheduleSlot[]>([]);

  const syncKey = open ? (subject?.id ?? "new") : "closed";
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (open) {
      setName(subject?.name ?? "");
      setProfessor(subject?.professor ?? "");
      setRoom(subject?.room ?? "");
      setCredits(subject?.credits ? String(subject.credits) : "");
      setSemester(subject?.semester ?? "");
      setColor(subject?.color ?? COLORS[0]);
      setSlots(parseSchedule(subject?.schedule));
    }
  }

  const updateSlot = (index: number, patch: Partial<ScheduleSlot>) => {
    setSlots((prev) =>
      prev.map((s, i) => (i === index ? { ...s, ...patch } : s))
    );
  };

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const createRun = useAction(createSubject, {
    onSuccess: close,
    successMessage: "Disciplina criada",
  });
  const updateRun = useAction(updateSubject, {
    onSuccess: close,
    successMessage: "Disciplina atualizada",
  });

  const submit = () => {
    if (!name.trim()) return;
    const input: SubjectInput = {
      name,
      professor: professor || null,
      room: room || null,
      credits: credits ? Number(credits) : null,
      semester: semester || null,
      color,
      schedule: slots.filter((s) => s.start && s.end),
    };
    if (subject) updateRun.run(subject.id, input);
    else createRun.run(input);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{subject ? "Editar disciplina" : t.studies.newSubject}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.name}</Label>
            <Input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.common.name}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Professor</Label>
              <Input value={professor} onChange={(e) => setProfessor(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Sala</Label>
              <Input value={room} onChange={(e) => setRoom(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Créditos</Label>
              <Input
                type="number"
                min={0}
                value={credits}
                onChange={(e) => setCredits(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Semestre</Label>
              <Input
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                placeholder="2026/2"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Cor</Label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={cn(
                    "size-6 rounded-full transition-transform",
                    color === c && "scale-110 ring-2 ring-ring ring-offset-2 ring-offset-background"
                  )}
                  style={{ backgroundColor: c }}
                  aria-label={c}
                />
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Horário de aulas</Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() =>
                  setSlots((prev) => [
                    ...prev,
                    { weekday: 1, start: "08:00", end: "09:30", room: null },
                  ])
                }
              >
                <PlusIcon />
                Adicionar horário
              </Button>
            </div>
            {slots.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Sem aulas cadastradas para esta disciplina.
              </p>
            )}
            <div className="space-y-2">
              {slots.map((s, i) => (
                <div
                  key={i}
                  className="grid grid-cols-[auto_1fr_1fr] items-center gap-2 sm:grid-cols-[auto_1fr_1fr_1fr_auto]"
                >
                  <Select
                    value={String(s.weekday)}
                    onValueChange={(v) => updateSlot(i, { weekday: Number(v) })}
                  >
                    <SelectTrigger className="w-[4.5rem]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {WEEKDAY_LABELS.map((label, day) => (
                        <SelectItem key={day} value={String(day)}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    type="time"
                    value={s.start}
                    onChange={(e) => updateSlot(i, { start: e.target.value })}
                  />
                  <Input
                    type="time"
                    value={s.end}
                    onChange={(e) => updateSlot(i, { end: e.target.value })}
                  />
                  <Input
                    value={s.room ?? ""}
                    onChange={(e) => updateSlot(i, { room: e.target.value })}
                    placeholder="Sala"
                    className="col-span-2 sm:col-span-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() =>
                      setSlots((prev) => prev.filter((_, idx) => idx !== i))
                    }
                  >
                    <Trash2Icon />
                    <span className="sr-only">Remover</span>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={createRun.pending || updateRun.pending}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={(createRun.pending || updateRun.pending) || !name.trim()}
          >
            {(createRun.pending || updateRun.pending) && (
              <Loader2Icon className="animate-spin" />
            )}
            {t.common.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AssignmentDialog({
  open,
  onOpenChange,
  assignment,
  subjects,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignment?: Assignment | null;
  subjects: Subject[];
}) {
  const t = useT();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [status, setStatus] = useState<Assignment["status"]>("pending");
  const [priority, setPriority] = useState<"low" | "medium" | "high" | "urgent">("medium");

  const syncKey = open ? (assignment?.id ?? "new") : "closed";
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (open) {
      setTitle(assignment?.title ?? "");
      setDescription(assignment?.description ?? "");
      setSubjectId(assignment?.subject_id ?? "");
      setDueAt(assignment?.due_at ? assignment.due_at.slice(0, 10) : "");
      setStatus(assignment?.status ?? "pending");
      setPriority(assignment?.priority ?? "medium");
    }
  }

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const createRun = useAction(createAssignment, {
    onSuccess: close,
    successMessage: "Trabalho criado",
  });
  const updateRun = useAction(updateAssignment, {
    onSuccess: close,
    successMessage: "Trabalho atualizado",
  });

  const submit = () => {
    if (!title.trim()) return;
    const input: AssignmentInput = {
      title,
      description: description || null,
      subject_id: subjectId || null,
      due_at: dueAt || null,
      status,
      priority,
    };
    if (assignment) updateRun.run(assignment.id, input);
    else createRun.run(input);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{assignment ? "Editar trabalho" : t.studies.newAssignment}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.title}</Label>
            <Input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.common.title}
            />
          </div>
          <div className="space-y-2">
            <Label>{t.common.description}</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t.studies.subject}</Label>
              <Select value={subjectId} onValueChange={setSubjectId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">{t.common.none}</SelectItem>
                  {subjects.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t.common.date}</Label>
              <Input type="date" value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t.common.status}</Label>
              <Select value={status} onValueChange={(v) => setStatus(v as Assignment["status"])}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Prioridade</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as typeof priority)}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITY_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={createRun.pending || updateRun.pending}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={(createRun.pending || updateRun.pending) || !title.trim()}
          >
            {(createRun.pending || updateRun.pending) && (
              <Loader2Icon className="animate-spin" />
            )}
            {t.common.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ExamDialog({
  open,
  onOpenChange,
  subjects,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjects: Subject[];
}) {
  const t = useT();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [examDate, setExamDate] = useState(toDateInputValue(new Date()));
  const [startAt, setStartAt] = useState("");
  const [location, setLocation] = useState("");
  const [content, setContent] = useState("");

  const syncKey = open ? "open" : "closed";
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (open) {
      setTitle("");
      setSubjectId("");
      setExamDate(toDateInputValue(new Date()));
      setStartAt("");
      setLocation("");
      setContent("");
    }
  }

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const run = useAction(createExam, {
    onSuccess: close,
    successMessage: "Prova agendada",
  });

  const submit = () => {
    if (!title.trim() || !examDate) return;
    run.run({
      title,
      subject_id: subjectId || null,
      exam_date: examDate,
      start_at: startAt || null,
      location: location || null,
      content: content || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.studies.newExam}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.title}</Label>
            <Input
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.common.title}
            />
          </div>
          <div className="space-y-2">
            <Label>{t.studies.subject}</Label>
            <Select value={subjectId} onValueChange={setSubjectId}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">{t.common.none}</SelectItem>
                {subjects.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>{t.common.date}</Label>
              <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Hora</Label>
              <Input type="time" value={startAt} onChange={(e) => setStartAt(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Local</Label>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Matéria (conteúdo)</Label>
            <Textarea value={content} onChange={(e) => setContent(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={run.pending}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={run.pending || !title.trim() || !examDate}
          >
            {run.pending && <Loader2Icon className="animate-spin" />}
            {t.common.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function StudySessionDialog({
  open,
  onOpenChange,
  subjects,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjects: Subject[];
}) {
  const t = useT();
  const router = useRouter();

  const [subjectId, setSubjectId] = useState("");
  const [topic, setTopic] = useState("");
  const [duration, setDuration] = useState("");
  const [studiedAt, setStudiedAt] = useState(toDateInputValue(new Date()));
  const [productivity, setProductivity] = useState("3");
  const [notes, setNotes] = useState("");

  const syncKey = open ? "open" : "closed";
  const [prevSyncKey, setPrevSyncKey] = useState(syncKey);
  if (syncKey !== prevSyncKey) {
    setPrevSyncKey(syncKey);
    if (open) {
      setSubjectId("");
      setTopic("");
      setDuration("");
      setStudiedAt(toDateInputValue(new Date()));
      setProductivity("3");
      setNotes("");
    }
  }

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const run = useAction(createStudySession, {
    onSuccess: close,
    successMessage: "Sessão registrada",
  });

  const submit = () => {
    const mins = Number(duration);
    if (!mins || mins <= 0) return;
    run.run({
      subject_id: subjectId || null,
      topic: topic || null,
      duration_minutes: mins,
      studied_at: studiedAt,
      productivity: Number(productivity),
      notes: notes || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.studies.newStudySession}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.studies.subject}</Label>
            <Select value={subjectId} onValueChange={setSubjectId}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">{t.common.none}</SelectItem>
                {subjects.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Tópico</Label>
            <Input value={topic} onChange={(e) => setTopic(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Duração (min)</Label>
              <Input
                type="number"
                min={1}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                placeholder="60"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.common.date}</Label>
              <Input
                type="date"
                value={studiedAt}
                onChange={(e) => setStudiedAt(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Produtividade</Label>
            <Select value={productivity} onValueChange={setProductivity}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} / 5
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>{t.common.notes}</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={run.pending}
          >
            {t.common.cancel}
          </Button>
          <Button
            type="button"
            onClick={submit}
            disabled={run.pending || !Number(duration) || Number(duration) <= 0}
          >
            {run.pending && <Loader2Icon className="animate-spin" />}
            {t.common.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
