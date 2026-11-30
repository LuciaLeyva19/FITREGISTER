export interface EjercicioRutina {
  id: number;
  nombre: string;
  grupo: string;
  series: number;
  repsObjetivo: number;
  descansoSeg: number;
  indicaciones?: string;
}

export interface DiaRutina {
  id: number;
  nombre: string;
  enfoque: string;
  ejercicios: EjercicioRutina[];
}

export interface Rutina {
  id: number;
  nombre: string;
  entrenador: string;
  dias: DiaRutina[];
}

// Lo que el cliente REALMENTE hizo (separado de los valores objetivo de la rutina)
export interface RegistroSerie {
  peso: number | null;
  reps: number | null;
}

export interface SesionHistorial {
  id: number;
  fecha: string;
  dia: string;
  completada: boolean;
  ejercicios: { nombre: string; series: RegistroSerie[] }[];
}

export type EstadoSolicitud = 'pendiente' | 'atendida' | 'rechazada';

export interface Solicitud {
  id: number;
  tipo: string;
  mensaje: string;
  estado: EstadoSolicitud;
  fecha: string;
}