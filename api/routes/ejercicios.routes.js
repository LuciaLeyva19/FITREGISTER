import { Router } from "express";
import { listar, crear, editar, archivar } from "../controllers/ejercicios.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { validar } from "../middlewares/validar.js";
import {
  idParamSchema,
  crearEjercicioSchema,
  editarEjercicioSchema,
} from "../utils/esquemas.js";

const router = Router();

// El catálogo lo administra el entrenador; el cliente ve sus ejercicios dentro de su rutina
router.use(verificarToken, permitirRoles("entrenador"));

router.get("/", listar);
router.post("/", validar(crearEjercicioSchema), crear);
router.put("/:id", validar(idParamSchema, "params"), validar(editarEjercicioSchema), editar);
router.delete("/:id", validar(idParamSchema, "params"), archivar);

export default router;
