import { crearSesion, listarSesiones, obtenerSemana } from "../services/sesiones.service.js";

export async function crear(req, res) {
  const sesion = await crearSesion(req.usuario.id, req.body);
  res.status(201).json({ sesion });
}

export async function listar(req, res) {
  const sesiones = await listarSesiones(req.usuario.id, req.consulta);
  res.json({ sesiones });
}

export async function semanaActual(req, res) {
  const semana = await obtenerSemana(req.usuario.id, req.consulta.fecha);
  res.json(semana);
}
