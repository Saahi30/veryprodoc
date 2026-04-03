import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ReportsClient } from "./reports-client";

export const metadata = { title: "Preventive Care Reports" };

export default async function ReportsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const role = (user.user_metadata?.role as string) ?? "PATIENT";
  if (role === "PATIENT") redirect("/dashboard/preventive-care");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Preventive Care Reports</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Summary metrics and trends for preventive care across your patient population.
        </p>
      </div>

      <ReportsClient />
    </div>
  );
}
