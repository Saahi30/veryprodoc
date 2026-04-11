export type AppointmentStatus =
  | "New"
  | "Ongoing"
  | "Completed"
  | "Cancelled"
  | "Delayed"
  | "No Show";

export type AppointmentCategory = "Initial Appointment" | "Followup Appointment";

export type Appointment = {
  id: string;
  name: string;
  phone: string;
  appointmentDate: string;
  appointmentWith: string;
  status: AppointmentStatus;
  appointmentType: string;
  category: AppointmentCategory;
  createdBy: string;
  createdAt: string;
};

const appointments = new Map<string, Appointment>();

export function listAppointments(): Appointment[] {
  return Array.from(appointments.values()).sort(
    (a, b) =>
      new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime()
  );
}

export function getAppointment(id: string) {
  return appointments.get(id) ?? null;
}

export function createAppointment(
  input: Omit<Appointment, "id" | "createdAt">
): Appointment {
  const appt: Appointment = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  appointments.set(appt.id, appt);
  return appt;
}

export function updateAppointment(
  id: string,
  patch: Partial<Appointment>
): Appointment | null {
  const current = appointments.get(id);
  if (!current) return null;
  const next = { ...current, ...patch, id: current.id };
  appointments.set(id, next);
  return next;
}

export function deleteAppointment(id: string): boolean {
  return appointments.delete(id);
}
