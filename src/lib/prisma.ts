import { PrismaClient } from "@/generated/prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

// Prisma 7 runtime bağlantısı için driver adapter gerekiyor.
// MySQL sunucusuyla uyumlu mariadb sürücüsünü kullanıyoruz.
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
    connectionLimit: 5,
    // MySQL 8 caching_sha2_password: sunucu yeniden başlayınca parola önbelleği
    // sıfırlanır; TLS'siz bağlantıda istemcinin RSA public key alması gerekir.
    // Yerel geliştirmede bunu açık tutuyoruz, aksi halde bağlantı havuzu
    // zaman aşımına uğrayıp API 500 döner.
    allowPublicKeyRetrieval: true,
  });
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: makeAdapter(),
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
