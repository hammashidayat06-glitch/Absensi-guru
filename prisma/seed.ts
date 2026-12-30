import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const BCRYPT_ROUNDS = 12;

interface SeedUser {
  username: string;
  email: string;
  fullName: string;
  password: string;
  roles: Role[];
  isActive?: boolean;
  mustChangePassword?: boolean;
}

async function upsertUserWithRoles(input: SeedUser) {
  const username = input.username.trim().toLowerCase();
  const email = input.email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  const user = await prisma.user.upsert({
    where: { username },
    update: {
      email,
      fullName: input.fullName,
      isActive: input.isActive ?? true,
    },
    create: {
      username,
      email,
      fullName: input.fullName,
      passwordHash,
      isActive: input.isActive ?? true,
      mustChangePassword: input.mustChangePassword ?? false,
    },
  });

  for (const role of input.roles) {
    await prisma.userRole.upsert({
      where: {
        userId_role: {
          userId: user.id,
          role,
        },
      },
      update: {},
      create: {
        userId: user.id,
        role,
      },
    });
  }

  return user;
}

async function main() {
  const adminUsername = process.env.SEED_ADMIN_USERNAME || "admin";
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@sekolah.local";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";

  const admin = await upsertUserWithRoles({
    username: adminUsername,
    email: adminEmail,
    fullName: "Admin TU Sekolah",
    password: adminPassword,
    roles: [Role.ADMIN],
  });
  console.log(`Seeded admin user: ${admin.username} (${admin.email})`);

  if (process.env.NODE_ENV !== "production") {
    const demoUsers: SeedUser[] = [
      {
        username: "budi.santoso",
        email: "budi.santoso@sekolah.local",
        fullName: "Budi Santoso, S.Pd.",
        password: "Password123!",
        roles: [Role.GURU, Role.WALI_KELAS],
      },
      {
        username: "siti.aminah",
        email: "siti.aminah@sekolah.local",
        fullName: "Siti Aminah, S.Pd.",
        password: "Password123!",
        roles: [Role.GURU],
      },
      {
        username: "piket.gerbang",
        email: "piket@sekolah.local",
        fullName: "Andi Pratama (Petugas Piket)",
        password: "Password123!",
        roles: [Role.PETUGAS_PIKET],
      },
      {
        username: "kepsek",
        email: "kepsek@sekolah.local",
        fullName: "Drs. Hendra Wijaya",
        password: "Password123!",
        roles: [Role.KEPALA_SEKOLAH],
      },
      {
        username: "nonaktif.demo",
        email: "nonaktif@sekolah.local",
        fullName: "Akun Nonaktif (Demo)",
        password: "Password123!",
        roles: [Role.GURU],
        isActive: false,
      },
    ];

    for (const demoUser of demoUsers) {
      const created = await upsertUserWithRoles(demoUser);
      console.log(`Seeded demo user: ${created.username} [${demoUser.roles.join(", ")}]`);
    }
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error("Failed to seed database:", error);
    await prisma.$disconnect();
    process.exit(1);
  });
