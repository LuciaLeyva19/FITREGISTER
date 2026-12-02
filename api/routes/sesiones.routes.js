import { Router } from "express";
import { crear } from "../controllers/sesiones.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import { crearSesionSchema } from "../utils/esquemas.js";

const router = Router();

router.post("/", verificarToken, permitirRoles("cliente"), validar(crearSesionSchema), crear);

export default router;