"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import { useAction } from "@/hooks/use-action";
import { createNote, updateNote, deleteNote } from "@/features/notes/actions";
import { Button } from "@/components/ui/button";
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
  PlusIcon,
  Trash2Icon,
  PinIcon,
  Loader2Icon,
  StickyNoteIcon,
} from "lucide-react";
import type { Note } from "@/types/database";
import type { SupportedLocale } from "@/lib/i18n/config";

export function NotesView({
  notes,
  locale,
}: {
  notes: Note[];
  locale: SupportedLocale;
}) {
  const router = useRouter();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Note | null>(null);

  const refresh = () => router.refresh();
  const deleteRun = useAction(deleteNote, { onSuccess: refresh, successMessage: "Nota excluída" });
  const pinRun = useAction(updateNote, { onSuccess: refresh });

  const sorted = [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updated_at.localeCompare(a.updated_at);
  });

  const openCreate = () => {
    setEditing(null);
    setDialogOpen(true);
  };

  const openEdit = (note: Note) => {
    setEditing(note);
    setDialogOpen(true);
  };

  return (
    <div>
      <div className="mb-4">
        <Button onClick={openCreate}>
          <PlusIcon />
          Nova nota
        </Button>
      </div>

      {sorted.length === 0 && (
        <div className="rounded-lg border border-dashed py-12 text-center">
          <StickyNoteIcon className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">
            Nenhuma nota. Capture uma ideia rapidamente.
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {sorted.map((note) => (
          <button
            key={note.id}
            onClick={() => openEdit(note)}
            className="group relative flex min-h-32 flex-col rounded-xl border bg-card p-4 text-left transition-colors hover:bg-muted"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 flex-1 truncate text-sm font-semibold">
                {note.title || "Sem título"}
              </p>
              <div className="flex shrink-0 items-center gap-1 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    pinRun.run(note.id, { pinned: !note.pinned });
                  }}
                  className="rounded p-1 text-muted-foreground hover:text-foreground"
                  aria-label="Fixar"
                >
                  <PinIcon className={cn("size-3.5", note.pinned && "fill-primary text-primary")} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteRun.run(note.id);
                  }}
                  className="rounded p-1 text-muted-foreground hover:text-destructive"
                  aria-label="Excluir"
                >
                  <Trash2Icon className="size-3.5" />
                </button>
              </div>
            </div>
            <p className="mt-1 line-clamp-4 flex-1 text-sm text-muted-foreground">
              {note.content}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {note.category ? `${note.category} · ` : ""}
              {formatDate(new Date(note.updated_at), locale)}
            </p>
          </button>
        ))}
      </div>

      <NoteDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        note={editing}
      />
    </div>
  );
}

function NoteDialog({
  open,
  onOpenChange,
  note,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  note: Note | null;
}) {
  const t = useT();
  const router = useRouter();
  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [category, setCategory] = useState(note?.category ?? "");

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const createRun = useAction(createNote, { onSuccess: close, successMessage: "Nota criada" });
  const updateRun = useAction(updateNote, { onSuccess: close, successMessage: "Nota atualizada" });

  const submit = () => {
    if (!content.trim()) return;
    if (note) {
      updateRun.run(note.id, {
        title: title || undefined,
        content,
        category: category || undefined,
      });
    } else {
      createRun.run({
        title: title || undefined,
        content,
        category: category || undefined,
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{note ? "Editar nota" : "Nova nota"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.title}</Label>
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Título" />
          </div>
          <div className="space-y-2">
            <Label>{t.common.description}</Label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Escreva sua nota..."
              rows={6}
            />
          </div>
          <div className="space-y-2">
            <Label>Categoria</Label>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Ideias" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button onClick={submit} disabled={(createRun.pending || updateRun.pending) || !content.trim()}>
            {(createRun.pending || updateRun.pending) && <Loader2Icon className="animate-spin" />}
            {t.common.save}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}