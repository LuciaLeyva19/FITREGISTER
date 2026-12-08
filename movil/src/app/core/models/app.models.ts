export interface EjercicioBase {
  id: number;
  nombre: string;
  grupoMuscular: string;
  instrucciones?: string | null;
  imagenUrl?: string | null;
}

export interface EjercicioRutina {
  id: number; // El ID de la fila en rutina_ejercicios
  orden: number;
  series: number;
  repeticiones: number; // Antes era repsObjetivo
  pesoObjetivoKg?: number;
  descansoSegundos?: number; // Antes era descansoSeg
  indicaciones?: string;
  ejercicio: EjercicioBase; // <-- Aquí está el cambio clave: viene anidado
}

export interface DiaRutina {
  id: number;
  nombre: string;
  enfoque: string; // El backend no envía "enfoque", pero lo dejamos para que no falle la vista. Puedes usar diaSemana si prefieres.
  diaSemana?: string;
  ejercicios: EjercicioRutina[];
}

export interface Rutina {
  id: number;
  nombre: string;
  entrenador?: string; // Puede que no venga en la respuesta
  dias: DiaRutina[];
}

// Lo que el cliente REALMENTE hizo (se usa en la pantalla de Sesión)
export interface RegistroSerie {
  rutinaEjercicioId: number;
  ejercicioId: number;
  numeroSerie: number;
  pesoKg: number | null;
  repeticiones: number | null;
}

// Para el Historial (lo que devuelve GET /sesiones)
export interface SesionHistorial {
  id: number;
  fecha: string;
  estado: string;
  rutina: { nombre: string };
  registros: {
    id: number;
    numeroSerie: number;
    pesoKg: number;
    repeticiones: number;
    ejercicio: { nombre: string };
  }[];
}

export type EstadoSolicitud = 'pendiente' | 'atendida' | 'rechazada';

export interface Solicitud {
  id: number;
  tipo: string;
  mensaje: string;
  estadoAtencion: EstadoSolicitud; // El backend lo llama así
  creadaEn: string;
}

export interface PerfilUsuario {
  id: number;
  nombre: string;
  apellidos: string;
  correo: string;
  entrenador: string | null; // El backend ahora envía el nombre
  cuestionario: {
    objetivo: string;
    experiencia: string;
    disponibilidad: string;
    equipo: string | null;
    lesiones: string | null;
    limitaciones: string | null;
    observaciones: string | null;
  } | null;
}