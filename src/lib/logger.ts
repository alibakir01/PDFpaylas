// Basit, yapılandırılmış (JSON satır) logger — sadece konsola yazar.
// Canlıda PM2/systemd/Docker bu çıktıyı otomatik dosyaya/rotasyona alır (12-factor).
// Konsol tabanlı olduğu için hem Node hem Edge runtime'da güvenle çalışır.
// İleride Sentry gibi bir servise geçmek istenirse tek yer burası.

type Level = "info" | "warn" | "error";
type Meta = Record<string, unknown>;

function emit(level: Level, message: string, meta?: Meta): void {
  const text = JSON.stringify({
    t: new Date().toISOString(),
    level,
    msg: message,
    ...(meta ?? {}),
  });
  if (level === "error") console.error(text);
  else if (level === "warn") console.warn(text);
  else console.log(text);
}

export const logger = {
  info: (message: string, meta?: Meta) => emit("info", message, meta),
  warn: (message: string, meta?: Meta) => emit("warn", message, meta),
  error: (message: string, meta?: Meta) => emit("error", message, meta),
};

// Bilinmeyen bir hatayı güvenli biçimde log meta'sına çevirir.
export function errorMeta(err: unknown): Meta {
  if (err instanceof Error) {
    return { error: err.message, name: err.name, stack: err.stack };
  }
  return { error: String(err) };
}
