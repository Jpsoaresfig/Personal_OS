import type { Metadata } from "next";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "@/lib/i18n/server";
import { PageHeader } from "@/features/shell/page-header";
import { TripsView } from "@/features/trips/trips-view";
import type { Trip, TripItem } from "@/types/database";

export const metadata: Metadata = { title: "Viagens" };

export default async function TripsPage() {
  const [locale, dict] = await Promise.all([getLocale(), getDictionary()]);
  const user = await getCurrentUser();

  let trips: Trip[] = [];
  let tripItems: TripItem[] = [];

  const supabase = await createClient();
  if (supabase && user) {
    const [tripsRes, itemsRes] = await Promise.all([
      supabase
        .from("trips")
        .select("*")
        .eq("user_id", user.id)
        .order("start_date", { ascending: false })
        .limit(50),
      supabase
        .from("trip_items")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at")
        .limit(200),
    ]);

    trips = (tripsRes.data ?? []) as Trip[];
    tripItems = (itemsRes.data ?? []) as TripItem[];
  }

  return (
    <div>
      <PageHeader title={dict.nav.trips} />
      <TripsView trips={trips} tripItems={tripItems} locale={locale} />
    </div>
  );
}