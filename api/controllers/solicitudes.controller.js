import {
  crearSolicitud,
  listarSolicitudes,
  atenderSolicitud,
} from "../services/solicitudes.service.js";

export async function crear(req, res) {
  const solicitud = await crearSolicitud(req.usuario.id, req.body);
  res.status(201).json({ solicitud });
}

export async function listar(req, res) {
  const solicitudes = await listarSolicitudes(req.usuario, req.consulta);
  res.json({ solicitudes });
}

export async function atender(req, res) {
  const solicitud = await atenderSolicitud(req.usuario.id, req.params.id, req.body);
  res.json({ solicitud });
}
