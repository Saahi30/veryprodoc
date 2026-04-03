import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const admin = await prisma.user.upsert({
    where: { email: "admin@veryprodoc.com" },
    update: {},
    create: {
      id: "seed-admin-001",
      name: "Admin User",
      email: "admin@veryprodoc.com",
      role: Role.ADMIN,
    },
  });

  const provider = await prisma.user.upsert({
    where: { email: "provider@veryprodoc.com" },
    update: {},
    create: {
      id: "seed-provider-001",
      name: "Dr. Jane Smith",
      email: "provider@veryprodoc.com",
      role: Role.PROVIDER,
    },
  });

  const patient = await prisma.user.upsert({
    where: { email: "patient@veryprodoc.com" },
    update: {},
    create: {
      id: "seed-patient-001",
      name: "John Doe",
      email: "patient@veryprodoc.com",
      role: Role.PATIENT,
    },
  });

  console.log("Seeded users:", { admin: admin.email, provider: provider.email, patient: patient.email });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
