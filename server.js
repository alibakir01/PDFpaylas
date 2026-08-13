// Plesk (Phusion Passenger) için uygulama başlangıç dosyası.
// Passenger `next start` komutunu değil, bu dosyayı çalıştırır ve
// dinlenecek portu PORT ortam değişkeni ile verir.
//
// Not: `npm run build` ile önceden production build alınmış olmalıdır.
const { createServer } = require("http");
const next = require("next");

const port = parseInt(process.env.PORT || "3000", 10);
const hostname = process.env.HOSTNAME || "0.0.0.0";

// dev: false -> production modu (.next içindeki build kullanılır)
const app = next({ dev: false, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer((req, res) => handle(req, res)).listen(port, () => {
    console.log(`> Sunucu hazır: http://${hostname}:${port}`);
  });
});
