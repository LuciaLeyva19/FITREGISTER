import {
  listarNotificaciones,
  marcarLeida,
  marcarTodasLeidas,
} from "../services/notificaciones.service.js";

export async function listar(req, res) {
  const resultado = await listarNotificaciones(req.usuario.id, req.consulta);
  res.json(resultado);
}

export async function leer(req, res) {
  const notificacion = await marcarLeida(req.usuario.id, req.params.id);
  res.json({ notificacion });
}

export async function leerTodas(req, res) {
  const actualizadas = await marcarTodasLeidas(req.usuario.id);
  res.json({ mensaje: "Notificaciones marcadas como leídas", actualizadas });
}
