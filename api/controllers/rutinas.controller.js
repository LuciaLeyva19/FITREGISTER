import {
  crearRutina,
  listarRutinas,
  editarRutina,
  archivarRutina,
  obtenerRutina,
  obtenerRutinaActiva,
  obtenerRutinaDelDia,
} from "../services/rutinas.service.js";

export async function crear(req, res) {
  const { rutina, creada } = await crearRutina(req.usuario.id, req.body);
  // 201 = se creó ahora; 200 = ya existía con ese operacionId (reintento), no se duplicó
  res.status(creada ? 201 : 200).json({ rutina });
}

export async function listar(req, res) {
  const rutinas = await listarRutinas(req.usuario.id, req.consulta);
  res.json({ rutinas });
}

export async function detalle(req, res) {
  const rutina = await obtenerRutina(req.usuario, req.params.id);
  res.json({ rutina });
}

export async function editar(req, res) {
  const rutina = await editarRutina(req.usuario.id, req.params.id, req.body);
  res.json({ rutina });
}

export async function archivar(req, res) {
  await archivarRutina(req.usuario.id, req.params.id);
  res.json({ mensaje: "Rutina archivada" });
}

export async function activa(req, res) {
  const rutina = await obtenerRutinaActiva(req.usuario.id);
  res.json({ rutina });
}

export async function delDia(req, res) {
  const resultado = await obtenerRutinaDelDia(req.usuario.id, req.consulta.fecha);
  res.json(resultado);
}
