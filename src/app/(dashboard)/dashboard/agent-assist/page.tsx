import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { AgentAssistClient } from "./agent-assist-client";

export const metadata = { title: "Agent Assist" };

export default async function AgentAssistPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return <AgentAssistClient />;
}
