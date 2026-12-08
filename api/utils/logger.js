import { pino } from "pino";

// Registros en JSON (una línea por evento). Con la telemetría activa, cada registro lleva
// trace_id/span_id y se envía también a Grafana (Loki), donde se liga con su traza.
export const logger = pino({ level: process.env.LOG_LEVEL || "info" });
