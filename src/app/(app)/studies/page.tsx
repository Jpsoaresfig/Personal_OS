import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { PageHeader } from "@/features/shell/page-header";
import { StudiesView } from "@/features/studies/studies-view";
import type {
  Assignment,
  Exam,
  StudySession,
  Subject,
} from "@/types/database";

export const metadata: Metadata = { title: "Estudos" };

export default async function StudiesPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const user = await getCurrentUser();

  let subjects: Subject[] = [];
  let assignments: Assignment[] = [];
  let exams: Exam[] = [];
  let sessions: StudySession[] = [];

  const supabase = await createClient();
  if (supabase && user) {
    const [subjectsRes, assignmentsRes, examsRes, sessionsRes] = await Promise.all([
      supabase.from("subjects").select("*").eq("user_id", user.id).order("name"),
      supabase
        .from("assignments")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("exams")
        .select("*")
        .eq("user_id", user.id)
        .order("exam_date"),
      supabase
        .from("study_sessions")
        .select("*")
        .eq("user_id", user.id)
        .order("studied_at", { ascending: false })
        .limit(300),
    ]);

    subjects = (subjectsRes.data ?? []) as Subject[];
    assignments = (assignmentsRes.data ?? []) as Assignment[];
    exams = (examsRes.data ?? []) as Exam[];
    sessions = (sessionsRes.data ?? []) as StudySession[];
  }

  return (
    <div>
      <PageHeader title={dict.nav.studies} />
      <StudiesView
        subjects={subjects}
        assignments={assignments}
        exams={exams}
        sessions={sessions}
        locale={locale}
      />
    </div>
  );
}
