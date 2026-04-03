import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { PatientDetailClient } from "./patient-detail-client";

export const metadata = { title: "Patient Preventive Care" };

type Props = { params: Promise<{ id: string }> };

export default async function PatientDetailPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const role = (user.user_metadata?.role as string) ?? "PATIENT";
  if (role === "PATIENT") redirect("/dashboard/preventive-care");

  return <PatientDetailClient patientId={id} currentUserId={user.id} />;
}
