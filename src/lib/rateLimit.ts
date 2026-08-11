// Basit, bellek-içi (in-memory) hız sınırlayıcı.
// Tek sunucu (VPS) için yeterlidir. NOT: Çok örnekli/serverless kurulumda
// örnekler arası paylaşılmaz ve sunucu yeniden başlayınca sayaçlar sıfırlanır;
// o durumda Redis gibi harici bir depo gerekir.

type Bucket = { count: number; resetAt: number };

const store = new Map<string, Bucket>();

// Ara sıra süresi dolmuş kayıtları temizle (bellek sızıntısını önlemek için).
let opsSinceSweep = 0;
function maybeSweep() {
  if (++opsSinceSweep < 500) return;
  opsSinceSweep = 0;
  const now = Date.now();
  for (const [key, b] of store) {
    if (b.resetAt <= now) store.delete(key);
  }
}

export type RateLimitStatus = {
  blocked: boolean;
  retryAfterSec: number;
};

// Anahtar için pencere içinde limit aşıldı mı? (sayacı ARTIRMAZ)
export function isRateLimited(key: string, limit: number): RateLimitStatus {
  const now = Date.now();
  const b = store.get(key);
  if (!b || b.resetAt <= now) return { blocked: false, retryAfterSec: 0 };
  if (b.count >= limit) {
    return { blocked: true, retryAfterSec: Math.max(1, Math.ceil((b.resetAt - now) / 1000)) };
  }
  return { blocked: false, retryAfterSec: 0 };
}

// Anahtar için bir "deneme" say. Pencere dolmuşsa yeniden başlatır.
export function registerAttempt(key: string, windowMs: number): void {
  maybeSweep();
  const now = Date.now();
  const b = store.get(key);
  if (!b || b.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }
  b.count += 1;
}

// Sayacı sıfırla (ör. başarılı giriş sonrası).
export function resetRateLimit(key: string): void {
  store.delete(key);
}

// İstekten istemci IP'sini çıkarır. Ters proxy (Nginx) arkasında
// X-Forwarded-For ayarlanmalıdır; yoksa yerel/dev'de "unknown" döner.
export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}
