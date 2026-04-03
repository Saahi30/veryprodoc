import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { RegistryClient } from "./registry-client";

export const metadata = { title: "Preventive Care Registry" };

export default async function RegistryPage() {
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
        <h1 className="text-2xl font-bold tracking-tight">Patient Registry</h1>
        <p className="text-muted-foreground text-sm mt-1">
          View and manage preventive care gaps across all patients.
        </p>
      </div>

      <RegistryClient userId={user.id} role={role} />
    </div>
  );
}
