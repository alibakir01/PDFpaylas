import type { NextConfig } from "next";

// Tüm yanıtlara uygulanan güvenlik başlıkları.
// Not: Sıkı bir Content-Security-Policy (CSP) bilerek eklenmedi — react-pdf
// worker/blob kullandığı için test edilmeden konursa görüntüleyiciyi bozabilir.
// CSP ayrı bir iş olarak ele alınmalı.
const securityHeaders = [
  // HTTPS'i tarayıcıya zorunlu kıldırır (sadece https'te etkili; http/localhost'ta yok sayılır).
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Tarayıcının MIME tipini "tahmin etmesini" engeller (inline dosya servisinde önemli).
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Clickjacking koruması: sayfa yalnızca aynı origin'de iframe'e alınabilir.
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  // Referrer bilgisini dış sitelere sızdırmamak için sınırla.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Kullanılmayan tarayıcı özelliklerini kapat.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  // Eski tarayıcılarda yansıyan XSS filtresini kapat (modern öneri).
  { key: "X-XSS-Protection", value: "0" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
