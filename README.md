![PDFpaylas](https://raw.githubusercontent.com/alibakir01/alibakir01/main/covers/PDFpaylas.png)

# Doküman Paylaşım

Admin'in PDF / resim / yazı dokümanları yükleyip seçtiği kullanıcılarla paylaştığı,
kullanıcıların da yalnızca kendileriyle paylaşılanları görüp okuduğu web uygulaması.
Büyük PDF'ler (150–300 sayfa) parça parça (HTTP Range) akıtılarak görüntülenir.

## Teknolojiler

- **Next.js 16** (App Router, TypeScript)
- **Prisma 7** + **MySQL** (mariadb driver adapter)
- **JWT** oturum (jose) + **bcrypt** şifre hash
- **react-pdf / pdf.js** büyük PDF görüntüleme
- **Tailwind CSS**

## Kurulum

1. Bağımlılıklar:
   ```bash
   npm install
   ```
2. `.env` dosyasını doldur (örnek değerler mevcut):
   ```
   DATABASE_URL="mysql://pdfapp:...@localhost:3306/pdf_paylasim"
   JWT_SECRET="uzun-rastgele-bir-deger"
   STORAGE_DIR="storage"
   ADMIN_EMAIL="admin@ornek.com"
   ADMIN_PASSWORD="..."
   ADMIN_NAME="Yönetici"
   ```
3. Veritabanı şemasını uygula ve ilk admini oluştur:
   ```bash
   npx prisma migrate dev
   npm run db:seed
   ```
4. Çalıştır:
   ```bash
   npm run dev
   ```
   → http://localhost:3000

## Roller ve akış

- **Admin** (`/admin`): doküman yükler, kullanıcı oluşturur, dokümanları kullanıcılarla paylaşır.
- **Kullanıcı** (`/panel`): yalnızca kendisiyle paylaşılan dokümanları görür ve okur.
- **Açık kayıt** (`/register`): kullanıcı kendi e-postasıyla kayıt olur. E-postasına 6 haneli **onay kodu** gider; kodu girince (`/verify`) hesap aktifleşir ve otomatik giriş yapılır. Doğrulanmamış hesap giriş yapamaz.
- **Şifremi unuttum** (`/forgot-password`): e-postaya tek kullanımlık **şifre yenileme bağlantısı** gider (`/reset-password?token=...`, 1 saat geçerli).
- Admin'in oluşturduğu kullanıcılar otomatik doğrulanmış sayılır.

## E-posta kurulumu

`.env` içindeki `MAIL_TRANSPORT` ile yönetilir:

- `MAIL_TRANSPORT=console` (varsayılan, **geliştirme**): e-posta gönderilmez, kod/bağlantı **sunucu terminaline** yazılır.
- `MAIL_TRANSPORT=smtp` (**production**): gerçek e-posta gönderir. Transactional bir servis öner (Resend / Amazon SES). Örnek (Resend SMTP):
  ```
  MAIL_TRANSPORT="smtp"
  MAIL_HOST="smtp.resend.com"
  MAIL_PORT="587"
  MAIL_SECURE="false"
  MAIL_USER="resend"
  MAIL_PASS="<Resend API anahtarın>"
  MAIL_FROM="Doküman Paylaşım <noreply@senindomain.com>"
  APP_URL="https://senindomain.com"
  ```
  > Kişisel Gmail SMTP production için önerilmez (rate limit, spam/teslim sorunları).

## Önemli dizinler

- `src/app/api/*` — API uçları (auth, users, documents, shares, files)
- `src/app/api/files/[id]` — yetki kontrollü + Range destekli dosya akıtma
- `src/lib/*` — prisma, auth, storage, guards yardımcıları
- `src/app/viewer/[id]` — doküman görüntüleyici (PDF/resim/yazı)
- `storage/` — yüklenen dosyalar (git'e girmez)
- `prisma/schema.prisma` — User / Document / Share modelleri

## Güvenlik notları

- Dosyalar public değil; her istekte "bu kullanıcı erişebilir mi?" kontrol edilir.
- Şifreler bcrypt ile hash'lenir; oturum httpOnly çerezde JWT ile tutulur.
- Üretimde `JWT_SECRET`'i ve tüm örnek şifreleri mutlaka değiştir.
