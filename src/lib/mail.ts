import nodemailer from "nodemailer";

// MAIL_TRANSPORT=console  -> e-postayı gerçek göndermez, terminale yazar (geliştirme)
// MAIL_TRANSPORT=smtp     -> SMTP ile gerçek e-posta gönderir (production)
const TRANSPORT = process.env.MAIL_TRANSPORT || "console";
const FROM = process.env.MAIL_FROM || "Doküman Paylaşım <noreply@localhost>";

type Mail = { to: string; subject: string; text: string; html?: string };

let cachedTransport: nodemailer.Transporter | null = null;

function smtpTransport() {
  if (cachedTransport) return cachedTransport;
  cachedTransport = nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port: Number(process.env.MAIL_PORT || 587),
    secure: process.env.MAIL_SECURE === "true", // 465 için true
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });
  return cachedTransport;
}

export async function sendMail({ to, subject, text, html }: Mail) {
  if (TRANSPORT === "smtp") {
    await smtpTransport().sendMail({ from: FROM, to, subject, text, html });
    return;
  }

  // console modu: terminale yaz
  console.log(
    "\n" +
      "════════════════ E-POSTA (dev/console) ════════════════\n" +
      `Kime   : ${to}\n` +
      `Konu   : ${subject}\n` +
      "--------------------------------------------------------\n" +
      text +
      "\n════════════════════════════════════════════════════════\n",
  );
}

export async function sendPasswordResetLink(to: string, link: string) {
  await sendMail({
    to,
    subject: "Şifre yenileme bağlantın",
    text:
      `Merhaba,\n\nŞifreni yenilemek için bağlantı:\n${link}\n\n` +
      `Bu bağlantı 1 saat geçerlidir. Sen istemediysen bu e-postayı yok say.`,
    html:
      `<p>Merhaba,</p><p>Şifreni yenilemek için aşağıdaki bağlantıya tıkla:</p>` +
      `<p><a href="${link}">${link}</a></p><p>Bu bağlantı 1 saat geçerlidir.</p>`,
  });
}
