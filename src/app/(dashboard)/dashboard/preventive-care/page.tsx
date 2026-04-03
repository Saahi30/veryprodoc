import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { PreventiveCareOverview } from "./overview-client";

export const metadata = { title: "Preventive Care" };

export default async function PreventiveCarePage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const role = (user.user_metadata?.role as string) ?? "PATIENT";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Preventive Care</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {role === "PATIENT"
            ? "Track your recommended screenings and vaccinations."
            : "Manage preventive care for your patients."}
        </p>
      </div>

      <PreventiveCareOverview userId={user.id} role={role} />
    </div>
  );
}
