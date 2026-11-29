import { Router } from "express";
import {
  crear,
  listar,
  detalle,
  editar,
  archivar,
  activa,
} from "../controllers/rutinas.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import {
  idParamSchema,
  crearRutinaSchema,
  editarRutinaSchema,
  filtroRutinasSchema,
} from "../utils/esquemas.js";

const router = Router();
const conId = validar(idParamSchema, "params");

router.use(verificarToken);

// Cliente. Va antes de /:id para que "activa" no se tome como un id
router.get("/activa", permitirRoles("cliente"), activa);

// Entrenador
router.get("/", permitirRoles("entrenador"), validar(filtroRutinasSchema, "query"), listar);
router.post("/", permitirRoles("entrenador"), validar(crearRutinaSchema), crear);
router.put("/:id", permitirRoles("entrenador"), conId, validar(editarRutinaSchema), editar);
router.delete("/:id", permitirRoles("entrenador"), conId, archivar);

// Ambos roles (el servicio revisa que la rutina sea suya)
router.get("/:id", conId, detalle);

export default router;
