import { DiaSemana } from './plan.model';

// Ejercicio asignado a un día de entrenamiento.
export interface EjercicioRutinaApi {
  ejercicioId: number;
  series: number;
  repeticiones: number;
  pesoObjetivoKg?: number;
  descansoSegundos?: number;
  indicaciones?: string;
}

// Día de entrenamiento.
export interface DiaRutinaApi {
  diaSemana: DiaSemana;
  nombre?: string;
  ejercicios: EjercicioRutinaApi[];
}

// Datos para editar una rutina.
export interface DatosRutinaApi {
  nombre: string;
  descripcion?: string;
  fechaInicio: string;
  fechaFin?: string;
  dias: DiaRutinaApi[];
}

// Datos para crear y asignar una rutina.
export interface CrearRutinaApi extends DatosRutinaApi {
  clienteId: number;
}

// Estados de una rutina.
export type EstadoRutinaApi =
  | 'activa'
  | 'finalizada'
  | 'archivada';

// Cliente asignado a una rutina.
export interface ClienteRutinaApi {
  id: number;
  nombre: string;
  apellidos: string;
}

// Resumen de una rutina.
export interface RutinaResumenApi {
  id: number;
  nombre: string;
  descripcion: string | null;
  fechaInicio: string;
  fechaFin: string | null;
  estado: EstadoRutinaApi;
  cliente: ClienteRutinaApi;
}

// Detalle de un ejercicio asignado.
export interface EjercicioRutinaDetalleApi {
  id: number;
  orden: number;
  series: number;
  repeticiones: number;
  pesoObjetivoKg: number | null;
  descansoSegundos: number | null;
  indicaciones: string | null;

  ejercicio: {
    id: number;
    nombre: string;
    grupoMuscular: string;
    imagenUrl: string | null;
  };
}

// Detalle de un día de entrenamiento.
export interface DiaRutinaDetalleApi {
  id: number;
  diaSemana: DiaSemana;
  nombre: string;
  orden: number;
  ejercicios: EjercicioRutinaDetalleApi[];
}

// Información completa de una rutina.
export interface RutinaDetalleApi extends RutinaResumenApi {
  dias: DiaRutinaDetalleApi[];
}

// Respuestas de la API.
export interface RespuestaRutinas {
  rutinas: RutinaResumenApi[];
}

export interface RespuestaRutina {
  rutina: RutinaDetalleApi;
}