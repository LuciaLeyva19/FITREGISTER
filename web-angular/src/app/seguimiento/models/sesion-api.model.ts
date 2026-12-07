import { DiaSemana } from '../../rutinas/models/plan.model';

export type TipoPlanApi = 'FREE' | 'PRO';

export interface RutinaSesionApi {
  id: number;
  nombre: string;
  estado: 'activa' | 'finalizada' | 'archivada';
}

export interface DiaSesionApi {
  id: number | null;
  diaSemana: DiaSemana;
  nombre: string;
}

export interface EjercicioSesionApi {
  id: number;
  nombre: string;
  grupoMuscular: string;
}

export interface RegistroSerieApi {
  id: number;
  rutinaEjercicioId: number | null;
  numeroSerie: number;
  pesoKg: number | null;
  repeticiones: number;
  ejercicio: EjercicioSesionApi;
}

export interface SesionHistorialApi {
  id: number;
  fecha: string;
  diaRealizado: DiaSemana;
  estado: string;
  rutina: RutinaSesionApi;
  dia: DiaSesionApi | null;
  semana: number;
  cuentaParaCumplimiento: boolean;
  registros: RegistroSerieApi[];
}

export interface RespuestaSesiones {
  plan: TipoPlanApi;
  historialDesde: string | null;
  sesiones: SesionHistorialApi[];
}