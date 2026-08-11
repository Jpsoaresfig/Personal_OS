"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useT } from "@/lib/i18n/client";
import { cn } from "@/lib/utils";
import { useAction } from "@/hooks/use-action";
import {
  createShoppingList,
  createShoppingItem,
  toggleShoppingItem,
  deleteShoppingItem,
  deleteShoppingList,
} from "@/features/shopping/actions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  PlusIcon,
  Trash2Icon,
  ShoppingCartIcon,
  Loader2Icon,
} from "lucide-react";
import type { ShoppingItem, ShoppingList } from "@/types/database";
export function ShoppingView({
  lists,
  items,
}: {
  lists: ShoppingList[];
  items: ShoppingItem[];
}) {
  const router = useRouter();

  const [listDialog, setListDialog] = useState(false);
  const [itemDialog, setItemDialog] = useState<{ open: boolean; listId: string }>({
    open: false,
    listId: "",
  });

  const refresh = () => router.refresh();
  const toggleItem = useAction(toggleShoppingItem, { onSuccess: refresh });
  const deleteItem = useAction(deleteShoppingItem, { onSuccess: refresh, successMessage: "Excluído" });
  const deleteList = useAction(deleteShoppingList, { onSuccess: refresh, successMessage: "Lista excluída" });

  const itemsByList = (listId: string) =>
    items.filter((item) => item.list_id === listId);

  return (
    <div>
      <div className="mb-4">
        <Button onClick={() => setListDialog(true)}>
          <PlusIcon />
          Nova lista
        </Button>
      </div>

      {lists.length === 0 && (
        <div className="rounded-lg border border-dashed py-12 text-center">
          <ShoppingCartIcon className="mx-auto size-8 text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">
            Nenhuma lista de compras. Crie uma para começar.
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {lists.map((list) => {
          const listItems = itemsByList(list.id);
          const pending = listItems.filter((item) => !item.checked);
          const done = listItems.filter((item) => item.checked);
          return (
            <Card key={list.id}>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base">{list.name}</CardTitle>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setItemDialog({ open: true, listId: list.id })}
                  >
                    <PlusIcon />
                    <span className="sr-only">Adicionar item</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => deleteList.run(list.id)}
                  >
                    <Trash2Icon />
                    <span className="sr-only">Excluir lista</span>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {listItems.length === 0 && (
                  <p className="text-sm text-muted-foreground">Lista vazia.</p>
                )}
                {[...pending, ...done].map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2.5 rounded-lg border bg-card px-2.5 py-2"
                  >
                    <Checkbox
                      checked={item.checked}
                      onCheckedChange={() => toggleItem.run(item.id)}
                      aria-label={item.name}
                    />
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate text-sm",
                        item.checked && "text-muted-foreground line-through"
                      )}
                    >
                      {item.name}
                      {item.quantity > 1 ? ` ×${item.quantity}` : ""}
                    </span>
                    {item.category && (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {item.category}
                      </span>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => deleteItem.run(item.id)}
                    >
                      <Trash2Icon />
                      <span className="sr-only">Excluir</span>
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <ListDialog open={listDialog} onOpenChange={setListDialog} />
      <ItemDialog
        open={itemDialog.open}
        onOpenChange={(open) => setItemDialog((prev) => ({ ...prev, open }))}
        listId={itemDialog.listId}
      />
    </div>
  );
}

function ListDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useT();
  const router = useRouter();
  const [name, setName] = useState("");

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const run = useAction(createShoppingList, { onSuccess: close, successMessage: "Lista criada" });

  const submit = () => {
    if (!name.trim()) return;
    run.run(name);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova lista de compras</DialogTitle>
        </DialogHeader>
        <div className="space-y-2">
          <Label>{t.common.name}</Label>
          <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Supermercado" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button onClick={submit} disabled={run.pending || !name.trim()}>
            {run.pending && <Loader2Icon className="animate-spin" />}
            {t.common.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ItemDialog({
  open,
  onOpenChange,
  listId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listId: string;
}) {
  const t = useT();
  const router = useRouter();
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [category, setCategory] = useState("");

  const close = () => {
    onOpenChange(false);
    router.refresh();
  };

  const run = useAction(createShoppingItem, { onSuccess: close, successMessage: "Item adicionado" });

  const submit = () => {
    if (!name.trim() || !listId) return;
    run.run({
      name,
      list_id: listId,
      quantity: Number(quantity) || 1,
      category: category || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar item</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.common.name}</Label>
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Leite" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Quantidade</Label>
              <Input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Categoria</Label>
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Laticínios" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
          <Button onClick={submit} disabled={run.pending || !name.trim()}>
            {run.pending && <Loader2Icon className="animate-spin" />}
            {t.common.create}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}