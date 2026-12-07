import { Router } from "express";
import {
  listar,
  vincular,
  detalle,
  sesiones,
  desvincular,
} from "../controllers/clientes.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import {
  idParamSchema,
  vincularPorCorreoSchema,
  historialSesionesSchema,
} from "../utils/esquemas.js";

const router = Router();
const conId = validar(idParamSchema, "params");

// Todas las rutas de clientes son solo para entrenadores
router.use(verificarToken, permitirRoles("entrenador"));

router.get("/", listar);
router.post("/", validar(vincularPorCorreoSchema), vincular);
router.get("/:id", conId, detalle);
router.get("/:id/sesiones", conId, validar(historialSesionesSchema, "query"), sesiones);
router.delete("/:id", conId, desvincular);

export default router;
