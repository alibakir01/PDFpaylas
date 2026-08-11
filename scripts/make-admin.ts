// Admin oluşturur veya var olan kullanıcıyı admin yapar.
//
// Kullanım:
//   npm run make-admin -- <email> [sifre] [isim]
//
// - Kullanıcı yoksa: [sifre] zorunlu, yeni ADMIN oluşturur.
// - Kullanıcı varsa: rolünü ADMIN yapar; [sifre] verilirse şifresini de günceller.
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
  const [email, password, name] = process.argv.slice(2);
  if (!email) {
    console.error("Kullanım: npm run make-admin -- <email> [sifre] [isim]");
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    const data: {
      role: "ADMIN";
      emailVerified: true;
      passwordHash?: string;
      name?: string;
    } = {
      role: "ADMIN",
      emailVerified: true,
    };
    if (password) data.passwordHash = await bcrypt.hash(password, 10);
    if (name) data.name = name;
    const u = await prisma.user.update({ where: { email }, data });
    console.log(`✔ ${u.email} artık ADMIN${password ? " (şifre güncellendi)" : ""}`);
  } else {
    if (!password) {
      console.error(
        "Yeni admin için şifre gerekli: npm run make-admin -- <email> <sifre> [isim]",
      );
      process.exit(1);
    }
    const u = await prisma.user.create({
      data: {
        email,
        name: name ?? "Yönetici",
        passwordHash: await bcrypt.hash(password, 10),
        role: "ADMIN",
        emailVerified: true,
      },
    });
    console.log(`✔ Yeni ADMIN oluşturuldu: ${u.email}`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e.message ?? e);
    await prisma.$disconnect();
    process.exit(1);
  });
