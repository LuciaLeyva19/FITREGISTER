import { prisma } from "../utils/prisma.js";
import { ErrorApi } from "../utils/ErrorApi.js";
import { notificarClientes } from "../utils/push.js";
import { obtenerEntrenadorId, obtenerClienteId } from "./perfiles.service.js";
import { verificarClienteVinculado } from "./clientes.service.js";
import {
  aTexto,
  diaDeLaSemana,
  hoy,
  nombreDia,
  numeroDia,
  semanaDeRutina,
} from "../utils/fechas.js";

// Qué se trae de la base para mostrar una rutina completa, en orden
const incluirDetalle = {
  cliente: { include: { usuario: true } },
  dias: {
    orderBy: { orden: "asc" },
    include: {
      ejercicios: { orderBy: { orden: "asc" }, include: { ejercicio: true } },
    },
  },
};

// Prisma regresa los Decimal como objeto; aquí se convierten a número
const aNumero = (valor) => (valor == null ? null : Number(valor));

function rutinaResumen(rutina) {
  return {
    id: rutina.id,
    nombre: rutina.nombre,
    descripcion: rutina.descripcion,
    fechaInicio: aTexto(rutina.fechaInicio),
    fechaFin: aTexto(rutina.fechaFin),
    estado: rutina.estado,
    operacionId: rutina.operacionId ?? null,
    cliente: {
      id: rutina.cliente.id,
      nombre: rutina.cliente.usuario.nombre,
      apellidos: rutina.cliente.usuario.apellidos,
    },
  };
}

function diaDetalle(dia) {
  return {
    id: dia.id,
    diaSemana: dia.diaSemana,
    nombre: dia.nombre,
    orden: dia.orden,
    ejercicios: dia.ejercicios.map((asignado) => ({
      id: asignado.id,
      orden: asignado.orden,
      series: asignado.series,
      repeticiones: asignado.repeticiones,
      pesoObjetivoKg: aNumero(asignado.pesoObjetivoKg),
      descansoSegundos: asignado.descansoSegundos,
      indicaciones: asignado.indicaciones,
      ejercicio: {
        id: asignado.ejercicio.id,
        nombre: asignado.ejercicio.nombre,
        grupoMuscular: asignado.ejercicio.grupoMuscular,
        instrucciones: asignado.ejercicio.instrucciones,
        imagenUrl: asignado.ejercicio.imagenUrl,
      },
    })),
  };
}

function rutinaDetalle(rutina) {
  return { ...rutinaResumen(rutina), dias: rutina.dias.map(diaDetalle) };
}

// Una rutina activa cuya fechaFin ya pasó se marca como "finalizada" la siguiente vez que
// alguien la consulta (igual que el plan Pro vencido). Así no hace falta un proceso programado.
async function finalizarVencidas(filtro) {
  await prisma.rutina.updateMany({
    where: { ...filtro, estado: "activa", fechaFin: { lt: new Date(`${hoy()}T00:00:00Z`) } },
    data: { estado: "finalizada" },
  });
}

// Todos los ejercicios deben ser generales o del propio entrenador, y no estar archivados
async function verificarEjerciciosDisponibles(entrenadorId, dias) {
  const ids = [...new Set(dias.flatMap((dia) => dia.ejercicios.map((e) => e.ejercicioId)))];

  const encontrados = await prisma.ejercicio.findMany({
    where: { id: { in: ids }, archivado: false, OR: [{ entrenadorId: null }, { entrenadorId }] },
    select: { id: true },
  });

  const disponibles = new Set(encontrados.map((e) => e.id));
  const faltantes = ids.filter((id) => !disponibles.has(id));
  if (faltantes.length > 0) {
    throw new ErrorApi(400, `Ejercicios no disponibles: ${faltantes.join(", ")}`);
  }
}

// Convierte los días del body en una escritura anidada. Los días se ordenan de lunes a domingo
// (sin importar cómo vengan); los ejercicios, en el orden de la lista.
const ejerciciosDelDia = (dia) =>
  dia.ejercicios.map((ej, j) => ({
    ejercicioId: ej.ejercicioId,
    orden: j + 1,
    series: ej.series,
    repeticiones: ej.repeticiones,
    pesoObjetivoKg: ej.pesoObjetivoKg,
    descansoSegundos: ej.descansoSegundos,
    indicaciones: ej.indicaciones,
  }));

const datosDia = (dia) => ({
  nombre: dia.nombre ?? nombreDia(dia.diaSemana),
  orden: numeroDia(dia.diaSemana),
});

function crearDias(dias) {
  return {
    create: dias.map((dia) => ({
      diaSemana: dia.diaSemana,
      ...datosDia(dia),
      ejercicios: { create: ejerciciosDelDia(dia) },
    })),
  };
}

function datosGenerales({ nombre, descripcion, fechaInicio, fechaFin }) {
  if (fechaFin && fechaFin < hoy()) {
    throw new ErrorApi(400, "La fecha de fin ya pasó");
  }
  return {
    nombre,
    descripcion: descripcion ?? null,
    fechaInicio: new Date(fechaInicio),
    fechaFin: fechaFin ? new Date(fechaFin) : null,
  };
}

// Límites de las transacciones que escriben días y ejercicios. Los de Prisma por defecto
// (2 s para abrirla y 5 s para terminarla) no alcanzan cuando Neon o Render despiertan.
const OPCIONES_TRANSACCION = { maxWait: 10000, timeout: 20000 };

// ─────────────── Entrenador ───────────────

// Rutina ya creada con ese operacionId (aunque después se haya archivado o finalizado)
async function buscarPorOperacion(entrenadorId, datos) {
  if (!datos.operacionId) return null;

  const rutina = await prisma.rutina.findUnique({
    where: { entrenadorId_operacionId: { entrenadorId, operacionId: datos.operacionId } },
    include: incluirDetalle,
  });
  if (rutina && rutina.clienteId !== datos.clienteId) {
    throw new ErrorApi(409, "Ese operacionId ya se usó para la rutina de otro cliente");
  }
  return rutina;
}

// Asigna una rutina nueva a un cliente vinculado. Regla: un cliente tiene una sola rutina
// activa; la anterior pasa a "finalizada" y su historial se conserva.
// Con operacionId es idempotente: si la rutina ya existe se regresa con creada = false.
export async function crearRutina(usuarioId, datos) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);

  // Reintento de una creación que sí llegó a guardarse
  const existente = await buscarPorOperacion(entrenadorId, datos);
  if (existente) return { rutina: rutinaDetalle(existente), creada: false };

  await verificarClienteVinculado(entrenadorId, datos.clienteId);
  await verificarEjerciciosDisponibles(entrenadorId, datos.dias);
  const generales = datosGenerales(datos);

  try {
    const rutina = await prisma.$transaction(async (tx) => {
      await tx.rutina.updateMany({
        where: { clienteId: datos.clienteId, estado: "activa" },
        data: { estado: "finalizada" },
      });

      return tx.rutina.create({
        data: {
          ...generales,
          entrenadorId,
          clienteId: datos.clienteId,
          operacionId: datos.operacionId ?? null,
          dias: crearDias(datos.dias),
        },
        include: incluirDetalle,
      });
    }, OPCIONES_TRANSACCION);

    notificarClientes([rutina.clienteId], {
      titulo: "Tienes una rutina nueva",
      cuerpo: `Tu entrenador te asignó "${rutina.nombre}"`,
      datos: { tipo: "rutina_asignada", rutinaId: rutina.id },
    });
    return { rutina: rutinaDetalle(rutina), creada: true };
  } catch (err) {
    // Dos envíos simultáneos con el mismo operacionId: el segundo choca con el índice único,
    // su transacción se deshace completa y se regresa la rutina que guardó el primero.
    if (err.code === "P2002" && datos.operacionId) {
      const ganadora = await buscarPorOperacion(entrenadorId, datos);
      if (ganadora) return { rutina: rutinaDetalle(ganadora), creada: false };
    }
    throw err;
  }
}

export async function listarRutinas(usuarioId, { clienteId } = {}) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  await finalizarVencidas({ entrenadorId });

  const rutinas = await prisma.rutina.findMany({
    where: { entrenadorId, clienteId, estado: { not: "archivada" } },
    include: { cliente: { include: { usuario: true } } },
    orderBy: { creadoEn: "desc" },
  });

  return rutinas.map(rutinaResumen);
}

async function obtenerRutinaPropia(entrenadorId, id) {
  const rutina = await prisma.rutina.findFirst({
    where: { id, entrenadorId, estado: { not: "archivada" } },
  });
  if (!rutina) {
    throw new ErrorApi(404, "Rutina no encontrada");
  }
  return rutina;
}

// Reemplaza los datos y los días/ejercicios de la rutina con los del body.
// Los días se actualizan por diaSemana, así un día que sigue en la rutina conserva su id y las
// sesiones ya registradas siguen apuntando a él. Solo se borran los días que el entrenador quitó;
// esas sesiones no se pierden (guardan su propia copia del día y los ejercicios hechos).
export async function editarRutina(usuarioId, id, datos) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  const actual = await obtenerRutinaPropia(entrenadorId, id);
  await verificarClienteVinculado(entrenadorId, actual.clienteId);
  await verificarEjerciciosDisponibles(entrenadorId, datos.dias);
  const generales = datosGenerales(datos);

  const rutina = await prisma.$transaction(async (tx) => {
    await tx.rutinaDia.deleteMany({
      where: { rutinaId: id, diaSemana: { notIn: datos.dias.map((d) => d.diaSemana) } },
    });

    for (const dia of datos.dias) {
      await tx.rutinaDia.upsert({
        where: { rutinaId_diaSemana: { rutinaId: id, diaSemana: dia.diaSemana } },
        update: { ...datosDia(dia), ejercicios: { deleteMany: {}, create: ejerciciosDelDia(dia) } },
        create: {
          rutinaId: id,
          diaSemana: dia.diaSemana,
          ...datosDia(dia),
          ejercicios: { create: ejerciciosDelDia(dia) },
        },
      });
    }

    return tx.rutina.update({ where: { id }, data: generales, include: incluirDetalle });
  }, OPCIONES_TRANSACCION);

  // Solo se avisa si es la rutina que el cliente está siguiendo
  if (rutina.estado === "activa") {
    notificarClientes([rutina.clienteId], {
      titulo: "Tu rutina cambió",
      cuerpo: `Tu entrenador hizo cambios en "${rutina.nombre}"`,
      datos: { tipo: "rutina_actualizada", rutinaId: rutina.id },
    });
  }
  return rutinaDetalle(rutina);
}

// "Eliminar" = archivar: deja de mostrarse, pero el historial de sesiones se conserva
export async function archivarRutina(usuarioId, id) {
  const entrenadorId = await obtenerEntrenadorId(usuarioId);
  await obtenerRutinaPropia(entrenadorId, id);

  await prisma.rutina.update({ where: { id }, data: { estado: "archivada" } });
}

// ─────────────── Ambos roles ───────────────

// El entrenador ve las rutinas que creó; el cliente, solo las suyas
export async function obtenerRutina(usuario, id) {
  const filtro =
    usuario.rol === "entrenador"
      ? { entrenadorId: await obtenerEntrenadorId(usuario.id) }
      : { clienteId: await obtenerClienteId(usuario.id) };

  const rutina = await prisma.rutina.findFirst({
    where: { id, ...filtro, estado: { not: "archivada" } },
    include: incluirDetalle,
  });
  if (!rutina) {
    throw new ErrorApi(404, "Rutina no encontrada");
  }
  return rutinaDetalle(rutina);
}

// ─────────────── Cliente ───────────────

// También la usa sesiones.service (calendario de la semana)
export async function buscarRutinaActiva(clienteId) {
  await finalizarVencidas({ clienteId });
  return prisma.rutina.findFirst({
    where: { clienteId, estado: "activa" },
    include: incluirDetalle,
  });
}

// La rutina vigente del cliente (toda la semana), o null si no tiene o ya terminó
export async function obtenerRutinaActiva(usuarioId) {
  const clienteId = await obtenerClienteId(usuarioId);
  const rutina = await buscarRutinaActiva(clienteId);
  return rutina ? rutinaDetalle(rutina) : null;
}

// Qué le toca entrenar al cliente en una fecha (por defecto, hoy).
// Los días de la rutina se repiten cada semana entre fechaInicio y fechaFin.
//   estado: "entrenamiento" | "descanso" | "sin_rutina" | "antes_de_inicio" | "despues_de_fin"
export async function obtenerRutinaDelDia(usuarioId, fecha = hoy()) {
  const clienteId = await obtenerClienteId(usuarioId);
  const rutina = await buscarRutinaActiva(clienteId);
  const diaSemana = diaDeLaSemana(fecha);
  const respuesta = { fecha, diaSemana, estado: "sin_rutina", semana: null, rutina: null, dia: null };

  if (!rutina) {
    return respuesta;
  }

  respuesta.rutina = rutinaResumen(rutina);
  if (fecha < aTexto(rutina.fechaInicio)) {
    return { ...respuesta, estado: "antes_de_inicio" };
  }
  if (rutina.fechaFin && fecha > aTexto(rutina.fechaFin)) {
    return { ...respuesta, estado: "despues_de_fin" };
  }

  const dia = rutina.dias.find((d) => d.diaSemana === diaSemana);
  return {
    ...respuesta,
    estado: dia ? "entrenamiento" : "descanso",
    semana: semanaDeRutina(rutina.fechaInicio, fecha),
    dia: dia ? diaDetalle(dia) : null,
  };
}
