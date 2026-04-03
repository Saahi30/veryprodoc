import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { PatientsClient } from "./patients-client";

export const metadata = { title: "Patients" };

export default async function PatientsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Patients</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Manage patient records and health information.
        </p>
      </div>
      <PatientsClient />
    </div>
  );
}
