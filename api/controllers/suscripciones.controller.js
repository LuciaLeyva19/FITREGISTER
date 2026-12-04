import { obtenerSuscripcion, activarPruebaPro } from "../services/suscripciones.service.js";

export async function actual(req, res) {
  const suscripcion = await obtenerSuscripcion(req.usuario.id);
  res.json({ suscripcion });
}

export async function activarPro(req, res) {
  const suscripcion = await activarPruebaPro(req.usuario.id);
  res.json({ mensaje: "Prueba de Pro activada", suscripcion });
}
