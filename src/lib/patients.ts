export type PatientStatus = "Active" | "At Risk" | "Churned";

export type Patient = {
  id: string;
  name: string;
  phone: string;
  email: string;
  age: number;
  gender: "Male" | "Female" | "Other";
  location: string;
  joined: string;
  status: PatientStatus;
  lastContacted: string | null;
};

const patients = new Map<string, Patient>();

export function listPatients(): Patient[] {
  return Array.from(patients.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export function getPatient(id: string) {
  return patients.get(id) ?? null;
}

export function createPatient(
  input: Omit<Patient, "id" | "joined" | "status" | "lastContacted"> & {
    status?: PatientStatus;
  }
): Patient {
  const patient: Patient = {
    id: crypto.randomUUID(),
    joined: new Date().toISOString(),
    status: input.status ?? "Active",
    lastContacted: null,
    name: input.name,
    phone: input.phone,
    email: input.email,
    age: input.age,
    gender: input.gender,
    location: input.location,
  };
  patients.set(patient.id, patient);
  return patient;
}

export function updatePatient(id: string, patch: Partial<Patient>): Patient | null {
  const current = patients.get(id);
  if (!current) return null;
  const next = { ...current, ...patch, id: current.id };
  patients.set(id, next);
  return next;
}

export function deletePatient(id: string): boolean {
  return patients.delete(id);
}
