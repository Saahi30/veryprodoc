import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  AdminDashboard,
  ProviderDashboard,
  PatientDashboard,
} from "@/features/dashboard/role-dashboards";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const role = (user?.user_metadata?.role as string) ?? "PATIENT";
  const firstName = user?.user_metadata?.full_name?.split(" ")[0] ?? "there";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Welcome back, {firstName} 👋
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Here&apos;s what&apos;s happening on your platform today.
        </p>
      </div>

      {role === "ADMIN" && <AdminDashboard />}
      {role === "PROVIDER" && <ProviderDashboard />}
      {role === "PATIENT" && <PatientDashboard />}
    </div>
  );
}
