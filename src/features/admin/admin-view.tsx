"use client";

import { useMemo, useState } from "react";

import { useLocale } from "@/lib/i18n/client";
import { formatCurrency, formatDate } from "@/lib/format";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ShieldCheckIcon, UsersIcon, ArrowDownLeftIcon, ArrowUpRightIcon } from "lucide-react";
import type { AdminMovementRow, AdminUserRow } from "@/features/admin/actions";

const MODULE_LABELS: Record<string, string> = {
  shopping: "Compras",
  trips: "Viagens",
  studies: "Estudos",
};

export function AdminView({
  users,
  movements,
}: {
  users: AdminUserRow[];
  movements: AdminMovementRow[];
}) {
  const locale = useLocale();
  const [tab, setTab] = useState("users");

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const m of movements) {
      if (m.kind === "income") income += m.amount;
      else expense += m.amount;
    }
    return { income, expense };
  }, [movements]);

  const adminCount = users.filter((u) => u.isAdmin).length;

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <UsersIcon className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Usuários</p>
              <p className="font-heading text-xl font-semibold">{users.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-violet-500/10 text-violet-500">
              <ShieldCheckIcon className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Admins</p>
              <p className="font-heading text-xl font-semibold">{adminCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
              <ArrowDownLeftIcon className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Receitas</p>
              <p className="font-heading text-xl font-semibold tabular-nums">
                {formatCurrency(totals.income, "EUR", locale)}
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 p-4">
            <span className="flex size-10 items-center justify-center rounded-lg bg-destructive/10 text-destructive">
              <ArrowUpRightIcon className="size-5" />
            </span>
            <div>
              <p className="text-sm text-muted-foreground">Despesas</p>
              <p className="font-heading text-xl font-semibold tabular-nums">
                {formatCurrency(totals.expense, "EUR", locale)}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="mt-6">
        <TabsList>
          <TabsTrigger value="users">Usuários ({users.length})</TabsTrigger>
          <TabsTrigger value="movements">Movimentações ({movements.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UsersIcon className="size-4 text-primary" />
                Usuários registrados
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead>Cidade</TableHead>
                    <TableHead>Moeda</TableHead>
                    <TableHead>Módulos</TableHead>
                    <TableHead>Criado em</TableHead>
                    <TableHead>Último acesso</TableHead>
                    <TableHead>Admin</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center text-muted-foreground">
                        Nenhum usuário.
                      </TableCell>
                    </TableRow>
                  )}
                  {users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="font-medium">{u.email ?? "—"}</TableCell>
                      <TableCell>{u.firstName || u.fullName || "—"}</TableCell>
                      <TableCell>{u.city ?? "—"}</TableCell>
                      <TableCell>{u.currency}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {u.enabledModules.length === 0 && <span className="text-muted-foreground">—</span>}
                          {u.enabledModules.map((m) => (
                            <Badge key={m} variant="outline">
                              {MODULE_LABELS[m] ?? m}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {u.createdAt ? formatDate(new Date(u.createdAt), locale) : "—"}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {u.lastSignInAt ? formatDate(new Date(u.lastSignInAt), locale) : "—"}
                      </TableCell>
                      <TableCell>
                        {u.isAdmin ? (
                          <Badge variant="outline" className="text-violet-500">
                            <ShieldCheckIcon className="size-3" />
                            Admin
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="movements">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowUpRightIcon className="size-4 text-primary" />
                Movimentações recentes
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Usuário</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Conta</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center text-muted-foreground">
                        Nenhuma movimentação.
                      </TableCell>
                    </TableRow>
                  )}
                  {movements.slice(0, 100).map((m) => (
                    <TableRow key={`${m.kind}-${m.id}`}>
                      <TableCell className="tabular-nums">
                        {formatDate(new Date(`${m.date}T00:00:00`), locale)}
                      </TableCell>
                      <TableCell>
                        {m.kind === "income" ? (
                          <Badge variant="outline" className="text-emerald-500">
                            <ArrowDownLeftIcon className="size-3" />
                            Receita
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-destructive">
                            <ArrowUpRightIcon className="size-3" />
                            Despesa
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>{m.userEmail ?? "—"}</TableCell>
                      <TableCell>{m.title}</TableCell>
                      <TableCell>{m.category ?? "—"}</TableCell>
                      <TableCell>{m.account ?? "—"}</TableCell>
                      <TableCell className="text-right font-medium tabular-nums">
                        {formatCurrency(m.amount, m.currency, locale)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
