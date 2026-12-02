import { crearSesion } from "../services/sesiones.service.js";

export async function crear(req, res) {
  const sesion = await crearSesion(req.usuario.id, req.body);
  res.status(201).json({ sesion });
}