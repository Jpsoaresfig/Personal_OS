"use client";

import { useMemo, useState } from "react";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import {
  deleteSubject,
  deleteAssignment,
  deleteExam,
  deleteStudySession,
} from "@/features/studies/actions";
import {
  SubjectDialog,
  AssignmentDialog,
  ExamDialog,
  StudySessionDialog,
} from "@/features/studies/dialogs";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  PlusIcon,
  Trash2Icon,
  PencilIcon,
  GraduationCapIcon,
  BookOpenIcon,
  CalendarDaysIcon,
  TimerIcon,
} from "lucide-react";
import type {
  Assignment,
  Exam,
  StudySession,
  Subject,
} from "@/types/database";
import type { SupportedLocale } from "@/lib/i18n/config";
import { WEEKDAY_LABELS, WEEKDAYS, parseSchedule } from "@/features/studies/schedule";

const STATUS_LABELS: Record<Assignment["status"], string> = {
  pending: "Pendente",
  in_progress: "Em andamento",
  submitted: "Entregue",
  graded: "Avaliado",
};

const STATUS_TONES: Record<Assignment["status"], string> = {
  pending: "bg-slate-500/15 text-slate-300",
  in_progress: "bg-amber-500/15 text-amber-400",
  submitted: "bg-sky-500/15 text-sky-400",
  graded: "bg-emerald-500/15 text-emerald-400",
};

const PRIORITY_LABELS: Record<Assignment["priority"], string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
  urgent: "Urgente",
};

export function StudiesView({
  subjects,
  assignments,
  exams,
  sessions,
  locale,
}: {
  subjects: Subject[];
  assignments: Assignment[];
  exams: Exam[];
  sessions: StudySession[];
  locale: SupportedLocale;
}) {
  const t = useT();

  const [tab, setTab] = useState("subjects");
  const [subjectDialog, setSubjectDialog] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [assignmentDialog, setAssignmentDialog] = useState(false);
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [examDialog, setExamDialog] = useState(false);
  const [sessionDialog, setSessionDialog] = useState(false);

  const subjectDelete = useAction(deleteSubject);
  const assignmentDelete = useAction(deleteAssignment);
  const examDelete = useAction(deleteExam);
  const sessionDelete = useAction(deleteStudySession);

  const subjectById = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const sortedAssignments = useMemo(() => {
    return [...assignments].sort((a, b) => {
      if (a.due_at && b.due_at) return a.due_at.localeCompare(b.due_at);
      if (a.due_at) return -1;
      if (b.due_at) return 1;
      return a.created_at.localeCompare(b.created_at);
    });
  }, [assignments]);

  const sortedExams = useMemo(() => {
    return [...exams].sort((a, b) => {
      const d = a.exam_date.localeCompare(b.exam_date);
      if (d !== 0) return d;
      return (a.start_at ?? "").localeCompare(b.start_at ?? "");
    });
  }, [exams]);

  const sortedSessions = useMemo(() => {
    return [...sessions].sort((a, b) => b.studied_at.localeCompare(a.studied_at));
  }, [sessions]);

  const scheduleByDay = useMemo(() => {
    const days = new Map<number, { subject: Subject; slot: ReturnType<typeof parseSchedule>[number] }[]>();
    for (const s of subjects) {
      for (const slot of parseSchedule(s.schedule)) {
        const list = days.get(slot.weekday) ?? [];
        list.push({ subject: s, slot });
        days.set(slot.weekday, list);
      }
    }
    for (const list of days.values()) {
      list.sort((a, b) => a.slot.start.localeCompare(b.slot.start));
    }
    return days;
  }, [subjects]);

  const openNewSubject = () => {
    setEditingSubject(null);
    setSubjectDialog(true);
  };
  const openEditSubject = (s: Subject) => {
    setEditingSubject(s);
    setSubjectDialog(true);
  };
  const openNewAssignment = () => {
    setEditingAssignment(null);
    setAssignmentDialog(true);
  };
  const openEditAssignment = (a: Assignment) => {
    setEditingAssignment(a);
    setAssignmentDialog(true);
  };

  const subjectName = (id: string | null) =>
    id ? subjectById.get(id)?.name ?? "—" : "—";

  const subjectColor = (id: string | null) => subjectById.get(id ?? "")?.color;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={openNewSubject}>
          <PlusIcon />
          {t.studies.newSubject}
        </Button>
        <Button variant="outline" onClick={openNewAssignment}>
          <PlusIcon />
          {t.studies.newAssignment}
        </Button>
        <Button variant="outline" onClick={() => setExamDialog(true)}>
          <PlusIcon />
          {t.studies.newExam}
        </Button>
        <Button variant="outline" onClick={() => setSessionDialog(true)}>
          <PlusIcon />
          {t.studies.newStudySession}
        </Button>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="subjects">{t.studies.subjects}</TabsTrigger>
          <TabsTrigger value="schedule">{t.studies.schedule}</TabsTrigger>
          <TabsTrigger value="assignments">{t.studies.assignments}</TabsTrigger>
          <TabsTrigger value="exams">{t.studies.exams}</TabsTrigger>
          <TabsTrigger value="sessions">{t.studies.studySessions}</TabsTrigger>
        </TabsList>

        <TabsContent value="subjects">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {subjects.length === 0 && (
              <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground sm:col-span-2 xl:col-span-3">
                {t.studies.noSubjects}
              </p>
            )}
            {subjects.map((s) => (
              <Card key={s.id}>
                <CardContent className="flex items-start gap-3 p-4">
                  <span
                    className="mt-0.5 size-3 shrink-0 rounded-full"
                    style={{ backgroundColor: s.color ?? "#6366f1" }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{s.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      <GraduationCapIcon className="mr-1 inline size-3" />
                      {s.professor || "—"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      <BookOpenIcon className="mr-1 inline size-3" />
                      {s.room ? `${s.room}` : "—"}
                      {s.credits ? ` · ${s.credits} créditos` : ""}
                      {s.semester ? ` · ${s.semester}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openEditSubject(s)}
                    >
                      <PencilIcon />
                      <span className="sr-only">Editar</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => subjectDelete.run(s.id)}
                    >
                      <Trash2Icon />
                      <span className="sr-only">Excluir</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="schedule">
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
            {WEEKDAYS.map((day) => {
              const items = scheduleByDay.get(day) ?? [];
              return (
                <div key={day} className="rounded-lg border bg-card p-2">
                  <p className="mb-2 text-center text-xs font-semibold uppercase text-muted-foreground">
                    {WEEKDAY_LABELS[day]}
                  </p>
                  {items.length === 0 ? (
                    <p className="rounded py-4 text-center text-[11px] text-muted-foreground/60">
                      —
                    </p>
                  ) : (
                    <div className="space-y-1.5">
                      {items.map(({ subject, slot }, i) => (
                        <div
                          key={i}
                          className="rounded-md p-2 text-xs"
                          style={{
                            backgroundColor: (subject.color ?? "#6366f1") + "22",
                          }}
                        >
                          <p
                            className="truncate font-semibold"
                            style={{ color: subject.color ?? "#6366f1" }}
                          >
                            {subject.name}
                          </p>
                          <p className="mt-0.5 tabular-nums text-muted-foreground">
                            {slot.start}–{slot.end}
                            {slot.room ? ` · ${slot.room}` : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {subjects.some((s) => parseSchedule(s.schedule).length > 0) ? null : (
            <p className="mt-4 rounded-lg border border-dashed py-6 text-center text-sm text-muted-foreground">
              {t.studies.noSchedule}
            </p>
          )}
        </TabsContent>

        <TabsContent value="assignments">
          <div className="space-y-2">
            {sortedAssignments.length === 0 && (
              <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                {t.studies.noAssignments}
              </p>
            )}
            {sortedAssignments.map((a) => {
              const done = a.status === "graded";
              return (
                <div
                  key={a.id}
                  className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5"
                >
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: subjectColor(a.subject_id) ?? "#64748b" }}
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "truncate text-sm font-medium",
                        done && "text-muted-foreground line-through"
                      )}
                    >
                      {a.title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {subjectName(a.subject_id)}
                      {a.due_at ? ` · ${formatDate(new Date(`${a.due_at}T00:00:00`), locale)}` : ""}
                    </p>
                  </div>
                  <Badge className={STATUS_TONES[a.status]} variant="outline">
                    {STATUS_LABELS[a.status]}
                  </Badge>
                  <Badge variant="outline" className="shrink-0">
                    {PRIORITY_LABELS[a.priority]}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => openEditAssignment(a)}
                  >
                    <PencilIcon />
                    <span className="sr-only">Editar</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => assignmentDelete.run(a.id)}
                  >
                    <Trash2Icon />
                    <span className="sr-only">Excluir</span>
                  </Button>
                </div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="exams">
          <div className="space-y-2">
            {sortedExams.length === 0 && (
              <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                Nenhuma prova agendada.
              </p>
            )}
            {sortedExams.map((e) => (
              <div
                key={e.id}
                className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5"
              >
                <CalendarDaysIcon className="size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{e.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {subjectName(e.subject_id)}
                    {e.location ? ` · ${e.location}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-sm tabular-nums">
                  {formatDate(new Date(`${e.exam_date}T00:00:00`), locale)}
                  {e.start_at ? ` · ${e.start_at}` : ""}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => examDelete.run(e.id)}
                >
                  <Trash2Icon />
                  <span className="sr-only">Excluir</span>
                </Button>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="sessions">
          <div className="space-y-2">
            {sortedSessions.length === 0 && (
              <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">
                {t.studies.noStudySessions}
              </p>
            )}
            {sortedSessions.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5"
              >
                <TimerIcon className="size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {s.topic || subjectName(s.subject_id)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {subjectName(s.subject_id)}
                    {s.productivity ? ` · Produtividade ${s.productivity}/5` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-sm tabular-nums">
                  {s.duration_minutes} min
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDate(new Date(`${s.studied_at}T00:00:00`), locale)}
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => sessionDelete.run(s.id)}
                >
                  <Trash2Icon />
                  <span className="sr-only">Excluir</span>
                </Button>
              </div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <SubjectDialog
        open={subjectDialog}
        onOpenChange={setSubjectDialog}
        subject={editingSubject}
      />
      <AssignmentDialog
        open={assignmentDialog}
        onOpenChange={setAssignmentDialog}
        assignment={editingAssignment}
        subjects={subjects}
      />
      <ExamDialog open={examDialog} onOpenChange={setExamDialog} subjects={subjects} />
      <StudySessionDialog
        open={sessionDialog}
        onOpenChange={setSessionDialog}
        subjects={subjects}
      />
    </div>
  );
}
