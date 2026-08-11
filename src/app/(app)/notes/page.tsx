import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { PageHeader } from "@/features/shell/page-header";
import { NotesView } from "@/features/notes/notes-view";
import type { Note } from "@/types/database";

export const metadata: Metadata = { title: "Notas" };

export default async function NotesPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const user = await getCurrentUser();

  let notes: Note[] = [];

  const supabase = await createClient();
  if (supabase && user) {
    const { data } = await supabase
      .from("notes")
      .select("*")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(200);
    notes = (data ?? []) as Note[];
  }

  return (
    <div>
      <PageHeader title={dict.nav.notes} />
      <NotesView notes={notes} locale={locale} />
    </div>
  );
}