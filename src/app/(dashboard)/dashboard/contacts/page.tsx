import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { ContactsClient } from "./contacts-client";

export const metadata = { title: "Contacts" };

export default async function ContactsPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div className="h-full flex flex-col">
      <div className="mb-4">
        <h1 className="text-2xl font-bold tracking-tight">Contacts</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Manage your contacts, lists, and segments.
        </p>
      </div>
      <ContactsClient />
    </div>
  );
}
