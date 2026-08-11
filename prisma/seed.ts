import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

function makeAdapter() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL tanımlı değil (.env)");
  const u = new URL(url);
  return new PrismaMariaDb({
    host: u.hostname,
    port: u.port ? Number(u.port) : 3306,
    user: decodeURIComponent(u.username),
    password: decodeURIComponent(u.password),
    database: u.pathname.replace(/^\//, ""),
  });
}

const prisma = new PrismaClient({ adapter: makeAdapter() });

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME ?? "Yönetici";

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL ve ADMIN_PASSWORD .env içinde tanımlı olmalı");
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await prisma.user.upsert({
    where: { email },
    // update'te passwordHash de yazılır — aksi halde .env'deki ADMIN_PASSWORD
    // değiştirilip seed tekrar çalıştırıldığında mevcut admin'in şifresi
    // sessizce eskisi kalırdı.
    update: { role: "ADMIN", name, emailVerified: true, passwordHash, tokenVersion: { increment: 1 } },
    create: { email, passwordHash, name, role: "ADMIN", emailVerified: true },
  });

  console.log(`✔ Admin hazır: ${admin.email} (id: ${admin.id})`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
