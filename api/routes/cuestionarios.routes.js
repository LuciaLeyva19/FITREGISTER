import { Router } from "express";
import { guardar, miCuestionario } from "../controllers/cuestionarios.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import { cuestionarioSchema } from "../utils/esquemas.js";

const router = Router();

router.use(verificarToken, permitirRoles("cliente"));

router.post("/", validar(cuestionarioSchema), guardar);
router.get("/mi-cuestionario", miCuestionario);

export default router;