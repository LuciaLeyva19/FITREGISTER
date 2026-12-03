import { Router } from "express";
import { crear, listar } from "../controllers/solicitudes.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import { crearSolicitudSchema } from "../utils/esquemas.js";

const router = Router();

// Por ahora solo el cliente; el entrenador las verá en notificaciones
router.use(verificarToken, permitirRoles("cliente"));

router.post("/", validar(crearSolicitudSchema), crear);
router.get("/", listar);

export default router;
