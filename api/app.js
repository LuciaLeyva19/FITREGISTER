import { randomUUID } from "node:crypto";
import express from "express";
import cors from "cors";
import { pinoHttp } from "pino-http";
import { trace } from "@opentelemetry/api";
import { Scalar } from "@scalar/express-api-reference";
import { logger } from "./utils/logger.js";

import saludRoutes from "./routes/salud.routes.js";
import authRoutes from "./routes/auth.routes.js";
import clientesRoutes from "./routes/clientes.routes.js";
import vinculosRoutes from "./routes/vinculos.routes.js";
import ejerciciosRoutes from "./routes/ejercicios.routes.js";
import rutinasRoutes from "./routes/rutinas.routes.js";
import { especificacion } from "./docs/openapi.js";
import { rutaNoEncontrada, manejarErrores } from "./middlewares/errores.js";
import imagenesRoutes from "./routes/imagenes.routes.js";
import sesionesRoutes from "./routes/sesiones.routes.js";
import cuestionariosRoutes from "./routes/cuestionarios.routes.js";
import solicitudesRoutes from "./routes/solicitudes.routes.js";
import suscripcionesRoutes from "./routes/suscripciones.routes.js";
import notificacionesRoutes from "./routes/notificaciones.routes.js";
import dispositivosRoutes from "./routes/dispositivos.routes.js";

const app = express();

const origenesPermitidos = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origen) => origen.trim())
  .filter(Boolean);

// Registro de cada petición (método, ruta, status, ms). El id es el de la traza de
// OpenTelemetry y se regresa en X-Request-Id para buscar la petición en Grafana.
app.use(
  pinoHttp({
    logger,
    genReqId: (req, res) => {
      const id = trace.getActiveSpan()?.spanContext().traceId ?? randomUUID();
      res.setHeader("X-Request-Id", id);
      return id;
    },
    autoLogging: {
      ignore: (req) => req.url.startsWith("/api/v1/docs") || req.url === "/api/v1/salud",
    },
    // Sin el token ni cabeceras completas en los registros
    serializers: {
      req: (req) => ({ method: req.method, url: req.url }),
      res: (res) => ({ statusCode: res.statusCode }),
    },
    customLogLevel: (req, res, err) =>
      err || res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info",
  })
);

app.use(cors({ origin: origenesPermitidos }));
app.use(express.json());

// Documentación interactiva
app.get("/api/v1/openapi.json", (req, res) => res.json(especificacion));
app.use(
  "/api/v1/docs",
  Scalar({ url: "/api/v1/openapi.json", pageTitle: "FITREGISTER API" })
);

// Rutas
app.use("/api/v1/salud", saludRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/clientes", clientesRoutes);
app.use("/api/v1/vinculos", vinculosRoutes);
app.use("/api/v1/ejercicios", ejerciciosRoutes);
app.use("/api/v1/rutinas", rutinasRoutes);
app.use("/api/v1/imagenes", imagenesRoutes);
app.use("/api/v1/sesiones", sesionesRoutes);
app.use("/api/v1/cuestionarios", cuestionariosRoutes);
app.use("/api/v1/solicitudes", solicitudesRoutes);
app.use("/api/v1/suscripciones", suscripcionesRoutes);
app.use("/api/v1/notificaciones", notificacionesRoutes);
app.use("/api/v1/dispositivos", dispositivosRoutes);
app.get(["/", "/api/v1"], (req, res) => res.redirect("/api/v1/docs"));

// Siempre al final
app.use(rutaNoEncontrada);
app.use(manejarErrores);

export default app;
