// Monitoreo con OpenTelemetry → Grafana Cloud (métricas, registros y trazas).
// Se carga ANTES que la app (`--import ./telemetria.js` en package.json) para poder
// instrumentar Express, http y pg. Si no hay OTEL_EXPORTER_OTLP_ENDPOINT no hace nada.
import "dotenv/config";
import { register } from "node:module";

if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
  // Hook de ESM: sin él no se instrumentan los módulos cargados con `import`
  register("@opentelemetry/instrumentation/hook.mjs", import.meta.url);

  const { NodeSDK } = await import("@opentelemetry/sdk-node");
  const { getNodeAutoInstrumentations } = await import("@opentelemetry/auto-instrumentations-node");

  // Los exportadores salen de las variables OTEL_*; aquí solo se fijan valores por defecto
  process.env.OTEL_SERVICE_NAME ??= "fitregister-api";
  process.env.OTEL_EXPORTER_OTLP_PROTOCOL ??= "http/protobuf";
  process.env.OTEL_TRACES_EXPORTER ??= "otlp";
  process.env.OTEL_METRICS_EXPORTER ??= "otlp";
  process.env.OTEL_LOGS_EXPORTER ??= "otlp";
  process.env.OTEL_METRIC_EXPORT_INTERVAL ??= "15000"; // envía métricas cada 15 s
  process.env.OTEL_METRIC_EXPORT_TIMEOUT ??= "10000";
  process.env.OTEL_RESOURCE_ATTRIBUTES ??= `deployment.environment=${
    process.env.RENDER ? "produccion" : "local"
  }`;

  const sdk = new NodeSDK({
    instrumentations: [
      getNodeAutoInstrumentations({
        // Sin ruido: cada lectura de archivo o DNS sería una traza
        "@opentelemetry/instrumentation-fs": { enabled: false },
        "@opentelemetry/instrumentation-dns": { enabled: false },
        "@opentelemetry/instrumentation-net": { enabled: false },
        "@opentelemetry/instrumentation-http": {
          // No trazar la documentación ni el chequeo de salud de Render
          ignoreIncomingRequestHook: (req) =>
            req.url?.startsWith("/api/v1/docs") || req.url === "/api/v1/salud",
        },
      }),
    ],
  });

  sdk.start();
  console.log(`Telemetría activa → ${process.env.OTEL_EXPORTER_OTLP_ENDPOINT}`);

  const apagar = () => sdk.shutdown().finally(() => process.exit(0));
  process.once("SIGTERM", apagar);
  process.once("SIGINT", apagar);
}
