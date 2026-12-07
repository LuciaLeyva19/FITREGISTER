import { Router } from "express";
import { listar, leer, leerTodas } from "../controllers/notificaciones.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import { idParamSchema, filtroNotificacionesSchema } from "../utils/esquemas.js";

const router = Router();

// La campanita es del entrenador
router.use(verificarToken, permitirRoles("entrenador"));

router.get("/", validar(filtroNotificacionesSchema, "query"), listar);
router.patch("/leer-todas", leerTodas);
router.patch("/:id/leer", validar(idParamSchema, "params"), leer);

export default router;
