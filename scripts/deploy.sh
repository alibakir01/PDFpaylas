#!/usr/bin/env bash
# ---------------------------------------------------------------------------
# Plesk sunucusunda deploy / güncelleme script'i.
# Kullanım (SSH ile, uygulama kökünde):
#   bash scripts/deploy.sh
#
# Yaptığı işler (sırayla):
#   1) Son kodu çeker (git varsa)
#   2) Bağımlılıkları kurar
#   3) Prisma client üretir (src/generated/prisma)
#   4) Veritabanı migration'larını uygular (migrate deploy)
#   5) Production build alır (next build + pdf worker kopyalama)
#   6) Passenger'a "yeniden başlat" sinyali verir (tmp/restart.txt)
#
# NOT: Bu script .env dosyasını DEĞİŞTİRMEZ. Ortam değişkenlerini ya Plesk
# Node.js panelinden ya da kök dizindeki .env dosyasından ayarla.
# ---------------------------------------------------------------------------
set -euo pipefail

# Script nerede olursa olsun proje köküne geç
cd "$(dirname "$0")/.."
echo "==> Proje kökü: $(pwd)"

# 1) Kod güncelle (git repo ise)
if [ -d .git ]; then
  echo "==> git pull"
  git pull --ff-only
else
  echo "==> .git yok, kod çekme atlandı (FTP ile yüklüyorsun)"
fi

# 2) Bağımlılıklar (package-lock varsa temiz kurulum)
if [ -f package-lock.json ]; then
  echo "==> npm ci"
  npm ci
else
  echo "==> npm install"
  npm install
fi

# 3) Prisma client (projede otomatik postinstall yok, elle şart)
echo "==> prisma generate"
npx prisma generate

# 4) DB migration (production: dev DEĞİL, deploy)
echo "==> prisma migrate deploy"
npx prisma migrate deploy

# 5) Production build
echo "==> npm run build"
npm run build

# 6) Passenger restart sinyali
echo "==> Passenger restart (tmp/restart.txt)"
mkdir -p tmp
touch tmp/restart.txt

echo ""
echo "==> Bitti. Uygulama yeniden başlatıldı."
echo "    Sorun olursa Plesk > Node.js > Logs'a bak."
