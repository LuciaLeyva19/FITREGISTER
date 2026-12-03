import { Router } from "express";
import { crear, listar } from "../controllers/sesiones.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import { crearSesionSchema, historialSesionesSchema } from "../utils/esquemas.js";

const router = Router();

router.use(verificarToken, permitirRoles("cliente"));

router.post("/", validar(crearSesionSchema), crear);
router.get("/", validar(historialSesionesSchema, "query"), listar);

export default router;
