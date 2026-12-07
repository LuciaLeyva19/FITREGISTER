import type{ Rutina, SesionHistorial, Solicitud } from '../models/app.models';

export const PERFIL_DEMO = {
  nombre: 'Cliente Demo',
  correo: 'cliente@demo.com',
  entrenador: 'Coach Demo',
  objetivo: 'Ganar masa muscular',
  experiencia: 'Intermedio',
};

// Lun a Dom; true = sesión completada (coincide con HISTORIAL_DEMO)
export const SEMANA_DEMO = [false, false, true, false, true, false, false];

// Pon null para ver el estado "aún no tienes rutina"
export const RUTINA_DEMO: Rutina | null = {
  id: 1,
  nombre: 'Fuerza base, 3 días',
  entrenador: 'Coach Demo',
  dias: [
    {
      id: 1, nombre: 'Día 1', enfoque: 'Pecho y tríceps',
      ejercicios: [
        { id: 1, nombre: 'Press de banca', grupo: 'Pecho', series: 4, repsObjetivo: 10, descansoSeg: 90, indicaciones: 'Baja controlado, sin rebotar la barra.' },
        { id: 2, nombre: 'Fondos en banco', grupo: 'Tríceps', series: 3, repsObjetivo: 12, descansoSeg: 60 },
      ],
    },
    {
      id: 2, nombre: 'Día 2', enfoque: 'Pierna',
      ejercicios: [
        { id: 3, nombre: 'Sentadilla', grupo: 'Pierna', series: 4, repsObjetivo: 8, descansoSeg: 120 },
        { id: 4, nombre: 'Peso muerto rumano', grupo: 'Pierna', series: 3, repsObjetivo: 10, descansoSeg: 90 },
      ],
    },
    {
      id: 3, nombre: 'Día 3', enfoque: 'Espalda y bíceps',
      ejercicios: [
        { id: 5, nombre: 'Jalón al pecho', grupo: 'Espalda', series: 4, repsObjetivo: 10, descansoSeg: 90 },
        { id: 6, nombre: 'Curl de bíceps', grupo: 'Bíceps', series: 3, repsObjetivo: 12, descansoSeg: 60 },
      ],
    },
  ],
};

export const HISTORIAL_DEMO: SesionHistorial[] = [
  {
    id: 2, fecha: '2026-11-20', dia: 'Día 2: Pierna', completada: true,
    ejercicios: [{ nombre: 'Sentadilla', series: [{ peso: 60, reps: 8 }, { peso: 60, reps: 8 }, { peso: 65, reps: 7 }, { peso: 65, reps: 6 }] }],
  },
  {
    id: 1, fecha: '2026-11-18', dia: 'Día 1: Pecho y tríceps', completada: true,
    ejercicios: [{ nombre: 'Press de banca', series: [{ peso: 40, reps: 10 }, { peso: 40, reps: 10 }, { peso: 45, reps: 9 }, { peso: 45, reps: 8 }] }],
  },
];

export const SOLICITUDES_DEMO: Solicitud[] = [
  { id: 1, tipo: 'Cambiar ejercicio', mensaje: 'Me molesta el hombro con los fondos en banco.', estado: 'atendida', fecha: '2026-11-19' },
  { id: 2, tipo: 'Consulta', mensaje: '¿Puedo mover el Día 3 al sábado?', estado: 'pendiente', fecha: '2026-11-22' },
];