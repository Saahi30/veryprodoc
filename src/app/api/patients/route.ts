import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createPatient, listPatients } from "@/lib/patients";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ patients: listPatients() });
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const { name, phone, email, age, gender, location } = body;
  if (!name || !phone || !email || !age || !gender || !location) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const patient = createPatient({
    name,
    phone,
    email,
    age: Number(age),
    gender,
    location,
  });
  return NextResponse.json({ patient });
}
