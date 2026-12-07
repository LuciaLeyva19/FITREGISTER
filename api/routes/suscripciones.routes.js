import { Router } from "express";
import { actual, activarPro } from "../controllers/suscripciones.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";

const router = Router();

// El plan es del entrenador
router.use(verificarToken, permitirRoles("entrenador"));

router.get("/actual", actual);
router.post("/activar-pro", activarPro);

export default router;
