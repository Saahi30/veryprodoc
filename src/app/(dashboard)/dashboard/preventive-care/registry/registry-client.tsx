"use client";

import { useRouter } from "next/navigation";
import { RegistryTable } from "@/features/preventive-care/components";
import { useRegistry } from "@/features/preventive-care/hooks";

type Props = {
  userId: string;
  role: string;
};

export function RegistryClient({ userId, role }: Props) {
  const router = useRouter();
  const { patients, loading, bulkOutreach } = useRegistry();

  return (
    <RegistryTable
      patients={patients}
      loading={loading}
      onBulkOutreach={role !== "PATIENT" ? bulkOutreach : undefined}
      currentUserId={userId}
      onPatientClick={(patientId) =>
        router.push(`/dashboard/preventive-care/patient/${patientId}`)
      }
    />
  );
}
