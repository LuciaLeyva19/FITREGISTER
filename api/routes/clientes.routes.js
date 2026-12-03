import { Router } from "express";
import { listar, vincular, detalle, desvincular } from "../controllers/clientes.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import { idParamSchema, vincularPorCorreoSchema } from "../utils/esquemas.js";

const router = Router();

// Todas las rutas de clientes son solo para entrenadores
router.use(verificarToken, permitirRoles("entrenador"));

router.get("/", listar);
router.post("/", validar(vincularPorCorreoSchema), vincular);
router.get("/:id", validar(idParamSchema, "params"), detalle);
router.delete("/:id", validar(idParamSchema, "params"), desvincular);

export default router;
