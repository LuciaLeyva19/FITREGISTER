import express from "express";
import cors from "cors";
import { Scalar } from "@scalar/express-api-reference";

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

const app = express();

const origenesPermitidos = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origen) => origen.trim())
  .filter(Boolean);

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
app.get(["/", "/api/v1"], (req, res) => res.redirect("/api/v1/docs"));

// Siempre al final
app.use(rutaNoEncontrada);
app.use(manejarErrores);

export default app;
