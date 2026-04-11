import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createAppointment, listAppointments } from "@/lib/appointments";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ appointments: listAppointments() });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const {
    name,
    phone,
    appointmentDate,
    appointmentWith,
    status,
    appointmentType,
    category,
  } = body;

  if (!name || !phone || !appointmentDate || !appointmentWith) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const appt = createAppointment({
    name,
    phone,
    appointmentDate,
    appointmentWith,
    status: status ?? "New",
    appointmentType: appointmentType ?? "Consultation",
    category: category ?? "Initial Appointment",
    createdBy: session.user?.name ?? "User",
  });
  return NextResponse.json({ appointment: appt });
}
