import { randomBytes } from "node:crypto";
import { PrismaClient, Role } from "@prisma/client";
import * as bcrypt from "bcryptjs";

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

  await prisma.schoolSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      schoolName: "SMP Negeri 1 Contoh",
      checkInTime: "07:00",
      lateThresholdTime: "07:15",
      checkOutTime: "15:00",
      updatedById: admin.id,
    },
  });
  console.log("Seeded default school settings (07:00 / 07:15 / 15:00)");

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

    const createdUsers = new Map<string, string>();
    for (const demoUser of demoUsers) {
      const created = await upsertUserWithRoles(demoUser);
      createdUsers.set(created.username, created.id);
      console.log(`Seeded demo user: ${created.username} [${demoUser.roles.join(", ")}]`);
    }

    const budiId = createdUsers.get("budi.santoso") ?? null;
    const sitiId = createdUsers.get("siti.aminah") ?? null;

    const class7A = await prisma.classroom.upsert({
      where: { name: "7A" },
      update: { homeroomTeacherId: budiId, isActive: true },
      create: {
        name: "7A",
        gradeLevel: "7",
        homeroomTeacherId: budiId,
        isActive: true,
      },
    });

    const class7B = await prisma.classroom.upsert({
      where: { name: "7B" },
      update: { homeroomTeacherId: sitiId, isActive: true },
      create: {
        name: "7B",
        gradeLevel: "7",
        homeroomTeacherId: sitiId,
        isActive: true,
      },
    });

    const demoStudents = [
      {
        nis: "2026001",
        fullName: "Ahmad Fauzan",
        classroomId: class7A.id,
        parentName: "Bpk. Ridwan",
        parentPhone: "6281234567890",
        parentConsent: true,
      },
      {
        nis: "2026002",
        fullName: "Aisyah Putri",
        classroomId: class7A.id,
        parentName: "Ibu Sari",
        parentPhone: "6281234567891",
        parentConsent: true,
      },
      {
        nis: "2026003",
        fullName: "Bima Saputra",
        classroomId: class7A.id,
        parentName: "Bpk. Joko",
        parentPhone: "6281234567892",
        parentConsent: false,
      },
      {
        nis: "2026004",
        fullName: "Citra Lestari",
        classroomId: class7B.id,
        parentName: "Ibu Dewi",
        parentPhone: "6281234567893",
        parentConsent: true,
      },
    ];

    for (const s of demoStudents) {
      await prisma.student.upsert({
        where: { nis: s.nis },
        update: {
          fullName: s.fullName,
          classroomId: s.classroomId,
          parentName: s.parentName,
          parentPhone: s.parentPhone,
          parentConsent: s.parentConsent,
          isActive: true,
        },
        create: {
          ...s,
          qrToken: `STU-${s.nis}-${randomBytes(4).toString("hex").toUpperCase()}`,
        },
      });
    }
    console.log("Seeded demo classrooms (7A, 7B) and 4 students.");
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
