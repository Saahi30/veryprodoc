import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { PromotionsClient } from "./promotions-client";

export const metadata = { title: "Promotions" };

export default async function PromotionsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Promotions</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Manage broadcast campaigns, templates, and re-engagement rules.
        </p>
      </div>
      <PromotionsClient />
    </div>
  );
}
