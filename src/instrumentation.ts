import type { Instrumentation } from "next";
import { logger, errorMeta } from "@/lib/logger";

// Next.js sunucusunda oluşan TÜM yakalanmamış hataları global olarak loglar.
// (Route handler'lar, Server Component render'ları, Server Action'lar…)
export const onRequestError: Instrumentation.onRequestError = (err, request, context) => {
  logger.error("Sunucu hatası", {
    path: request.path,
    method: request.method,
    routePath: context.routePath,
    routeType: context.routeType,
    ...errorMeta(err),
  });
};
