import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ConversationsClient } from "./conversations-client";

export const metadata = { title: "Conversations" };

export default async function ConversationsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const role = (user.user_metadata?.role as string) ?? "PATIENT";

  return <ConversationsClient userRole={role} />;
}
