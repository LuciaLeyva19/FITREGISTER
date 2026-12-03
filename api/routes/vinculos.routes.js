import { Router } from "express";
import {
  codigo,
  regenerar,
  vincularConCodigo,
  miEntrenador,
} from "../controllers/vinculos.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import { vincularPorCodigoSchema } from "../utils/esquemas.js";

const router = Router();

router.use(verificarToken);

// Entrenador: su código para compartirlo con sus clientes
router.get("/codigo", permitirRoles("entrenador"), codigo);
router.post("/codigo", permitirRoles("entrenador"), regenerar);

// Cliente: se vincula escribiendo el código del entrenador
router.post("/", permitirRoles("cliente"), validar(vincularPorCodigoSchema), vincularConCodigo);
router.get("/mi-entrenador", permitirRoles("cliente"), miEntrenador);

export default router;
