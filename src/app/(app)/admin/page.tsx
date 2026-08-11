import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getAdminOverview } from "@/features/admin/actions";
import { AdminView } from "@/features/admin/admin-view";
import { PageHeader } from "@/features/shell/page-header";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  const result = await getAdminOverview();
  if ("error" in result) {
    if (result.error === "unauthorized") redirect("/login");
    if (result.error === "forbidden") redirect("/dashboard");
    return (
      <p className="text-sm text-muted-foreground">
        Painel de administração indisponível: {result.error}
      </p>
    );
  }

  return (
    <div>
      <PageHeader title="Admin" description="Usuários e movimentações do sistema." />
      <AdminView users={result.users} movements={result.movements} />
    </div>
  );
}
