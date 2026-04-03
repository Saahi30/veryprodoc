import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { OutreachClient } from "./outreach-client";

export const metadata = { title: "Outreach Tasks" };

export default async function OutreachPage() {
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
        <h1 className="text-2xl font-bold tracking-tight">Outreach Tasks</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Manage outreach for patients with overdue preventive care items.
        </p>
      </div>

      <OutreachClient />
    </div>
  );
}
