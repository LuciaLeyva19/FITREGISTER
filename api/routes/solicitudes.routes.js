import { Router } from "express";
import { crear, listar, atender } from "../controllers/solicitudes.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import {
  crearSolicitudSchema,
  filtroSolicitudesSchema,
  atenderSolicitudSchema,
  idParamSchema,
} from "../utils/esquemas.js";

const router = Router();

router.use(verificarToken);

// Cliente: envía; entrenador: atiende o rechaza; ambos consultan las suyas
router.post("/", permitirRoles("cliente"), validar(crearSolicitudSchema), crear);
router.get("/", validar(filtroSolicitudesSchema, "query"), listar);
router.patch(
  "/:id",
  permitirRoles("entrenador"),
  validar(idParamSchema, "params"),
  validar(atenderSolicitudSchema),
  atender
);

export default router;
