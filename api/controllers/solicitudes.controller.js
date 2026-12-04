import { crearSolicitud, listarSolicitudes } from "../services/solicitudes.service.js";

export async function crear(req, res) {
  const solicitud = await crearSolicitud(req.usuario.id, req.body);
  res.status(201).json({ solicitud });
}

export async function listar(req, res) {
  const solicitudes = await listarSolicitudes(req.usuario.id);
  res.json({ solicitudes });
}
