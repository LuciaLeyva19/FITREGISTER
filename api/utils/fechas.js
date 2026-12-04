// Fechas "de calendario" (AAAA-MM-DD) para las rutinas semanales.
// El "hoy" se calcula en la zona horaria del gimnasio, no en la del servidor (Neon/hosting usan UTC).
const ZONA = process.env.ZONA_HORARIA || "America/Hermosillo";

// Lunes primero, como se muestra en la app
export const DIAS_SEMANA = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"];

const UN_DIA = 24 * 60 * 60 * 1000;

// 1 = lunes ... 7 = domingo. Se usa como "orden" de los días de la rutina
export const numeroDia = (diaSemana) => DIAS_SEMANA.indexOf(diaSemana) + 1;

// "lunes" -> "Lunes", "miercoles" -> "Miércoles" (nombre por defecto de un día)
const NOMBRES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const nombreDia = (diaSemana) => NOMBRES[DIAS_SEMANA.indexOf(diaSemana)];

// Fecha de hoy en la zona del gimnasio, como "AAAA-MM-DD"
export function hoy() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date());
}

// Las fechas @db.Date llegan de Prisma como Date a medianoche UTC
export const aTexto = (fecha) => (fecha ? fecha.toISOString().slice(0, 10) : null);

const aDate = (texto) => new Date(`${texto}T00:00:00Z`);

// Día de la semana de una fecha "AAAA-MM-DD"
export function diaDeLaSemana(texto) {
  const domingoPrimero = aDate(texto).getUTCDay(); // 0 = domingo
  return DIAS_SEMANA[(domingoPrimero + 6) % 7];
}

// "2026-12-03" menos 29 días -> "2026-11-04"
export function restarDias(texto, dias) {
  return aTexto(new Date(aDate(texto).getTime() - dias * UN_DIA));
}

// El lunes de la semana de una fecha (las semanas van de lunes a domingo)
export function lunesDeLaSemana(texto) {
  return restarDias(texto, DIAS_SEMANA.indexOf(diaDeLaSemana(texto)));
}

// Semana de la rutina en la que cae una fecha (1 = la semana en que empieza).
// Las semanas van de lunes a domingo, aunque la rutina empiece a media semana.
export function semanaDeRutina(fechaInicio, texto) {
  const lunesDe = (d) => d.getTime() - ((d.getUTCDay() + 6) % 7) * UN_DIA;
  return Math.floor((lunesDe(aDate(texto)) - lunesDe(fechaInicio)) / (7 * UN_DIA)) + 1;
}
