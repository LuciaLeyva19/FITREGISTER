import { Router } from "express";
import {
  registro,
  login,
  perfil,
  actualizarPerfil,
  actualizarContrasena,
  eliminarCuenta,
} from "../controllers/auth.controller.js";
import { validar } from "../middlewares/validar.js";
import { verificarToken } from "../middlewares/auth.js";
import {
  registroSchema,
  loginSchema,
  editarPerfilSchema,
  cambiarContrasenaSchema,
  eliminarCuentaSchema,
} from "../utils/esquemas.js";

const router = Router();

router.post("/registro", validar(registroSchema), registro);
router.post("/login", validar(loginSchema), login);
router.get("/perfil", verificarToken, perfil);

// Mi cuenta (entrenador y cliente)
router.patch("/perfil", verificarToken, validar(editarPerfilSchema), actualizarPerfil);
router.patch("/contrasena", verificarToken, validar(cambiarContrasenaSchema), actualizarContrasena);
router.delete("/cuenta", verificarToken, validar(eliminarCuentaSchema), eliminarCuenta);

export default router;
