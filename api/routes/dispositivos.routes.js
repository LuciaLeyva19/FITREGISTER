import { Router } from "express";
import { registrar, eliminar } from "../controllers/dispositivos.controller.js";
import { validar } from "../middlewares/validar.js";
import { verificarToken } from "../middlewares/auth.js";
import { dispositivoSchema, eliminarDispositivoSchema } from "../utils/esquemas.js";

const router = Router();

router.use(verificarToken);

router.post("/", validar(dispositivoSchema), registrar);
router.delete("/", validar(eliminarDispositivoSchema), eliminar);

export default router;
