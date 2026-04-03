import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { FeedbacksClient } from "./feedbacks-client";

export const metadata = { title: "Feedbacks" };

export default async function FeedbacksPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return <FeedbacksClient />;
}
