import { Router } from "express";
import { subirEjercicio } from "../controllers/imagenes.controller.js";
import { verificarToken, permitirRoles } from "../middlewares/auth.js";
import { subirImagen, exigirImagen } from "../middlewares/subirImagen.js";

const router = Router();

// Solo entrenadores. El token se revisa ANTES que multer: a quien no esté autorizado ni se le procesa el archivo
router.use(verificarToken, permitirRoles("entrenador"));

router.post("/ejercicios", subirImagen.single("imagen"), exigirImagen, subirEjercicio);

export default router;