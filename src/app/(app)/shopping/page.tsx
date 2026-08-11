import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "@/lib/i18n/server";
import { PageHeader } from "@/features/shell/page-header";
import { ShoppingView } from "@/features/shopping/shopping-view";
import type { ShoppingItem, ShoppingList } from "@/types/database";

export const metadata: Metadata = { title: "Compras" };

export default async function ShoppingPage() {
  const dict = await getDictionary();
  const user = await getCurrentUser();

  let lists: ShoppingList[] = [];
  let items: ShoppingItem[] = [];

  const supabase = await createClient();
  if (supabase && user) {
    const [listsRes, itemsRes] = await Promise.all([
      supabase
        .from("shopping_lists")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at")
        .limit(50),
      supabase
        .from("shopping_items")
        .select("*")
        .eq("user_id", user.id)
        .order("position")
        .limit(200),
    ]);

    lists = (listsRes.data ?? []) as ShoppingList[];
    items = (itemsRes.data ?? []) as ShoppingItem[];
  }

  return (
    <div>
      <PageHeader title={dict.nav.shopping} />
      <ShoppingView lists={lists} items={items} />
    </div>
  );
}