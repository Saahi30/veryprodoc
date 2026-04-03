import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { AnalyticsClient } from "./analytics-client";

export const metadata = { title: "Conversation Analytics" };

export default async function AnalyticsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Conversation Analytics</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Insights and trends across all communication channels.
        </p>
      </div>

      <AnalyticsClient />
    </div>
  );
}
