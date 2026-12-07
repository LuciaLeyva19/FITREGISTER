import { Router } from "express";
import { crear, listar, semanaActual } from "../controllers/sesiones.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import {
  crearSesionSchema,
  historialSesionesSchema,
  consultaDiaSchema,
} from "../utils/esquemas.js";

const router = Router();

router.use(verificarToken, permitirRoles("cliente"));

router.post("/", validar(crearSesionSchema), crear);
router.get("/", validar(historialSesionesSchema, "query"), listar);
// Calendario: ?fecha=AAAA-MM-DD opcional para ver otra semana (por defecto, la actual)
router.get("/semana-actual", validar(consultaDiaSchema, "query"), semanaActual);

export default router;
