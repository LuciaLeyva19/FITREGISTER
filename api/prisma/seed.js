// Catálogo general de ejercicios (entrenadorId = null): lo ven todos los entrenadores.
// Uso: npm run seed. Es idempotente: si un ejercicio general con ese nombre ya existe,
// solo actualiza su grupo e instrucciones; no crea duplicados.
// Los grupos son los mismos que ofrece la PWA al crear ejercicios.
import "dotenv/config";
import { prisma } from "../utils/prisma.js";

const EJERCICIOS = [
  // Pecho
  ["Press de banca con barra", "Pecho", "Acostado en el banco, baja la barra al pecho con los codos a unos 45° y empuja hasta extender los brazos sin bloquear."],
  ["Press inclinado con mancuernas", "Pecho", "En banco inclinado a 30–45°, baja las mancuernas a los lados del pecho y súbelas juntándolas arriba."],
  ["Aperturas con mancuernas", "Pecho", "Con los codos ligeramente flexionados, abre los brazos en arco hasta sentir el estiramiento y regresa apretando el pecho."],
  ["Lagartijas", "Pecho", "Manos a la anchura de los hombros, cuerpo recto de cabeza a talones; baja hasta casi tocar el piso y empuja."],
  // Espalda
  ["Dominadas", "Espalda", "Agarre prono un poco más ancho que los hombros; sube hasta pasar la barbilla por la barra y baja controlado."],
  ["Jalón al pecho en polea", "Espalda", "Torso ligeramente inclinado hacia atrás; jala la barra hacia la parte alta del pecho juntando los omóplatos."],
  ["Remo con barra", "Espalda", "Cadera atrás y espalda recta a unos 45°; lleva la barra al abdomen y bájala sin redondear la espalda."],
  ["Remo con mancuerna a una mano", "Espalda", "Apoya rodilla y mano en el banco; sube la mancuerna hacia la cadera manteniendo el codo pegado."],
  ["Peso muerto", "Espalda", "Barra pegada a las piernas, espalda neutra; empuja el piso con los pies y extiende cadera y rodillas a la vez."],
  // Piernas
  ["Sentadilla con barra", "Piernas", "Barra sobre los trapecios, pies a la anchura de los hombros; baja hasta que el muslo quede paralelo al piso con el pecho arriba."],
  ["Prensa de piernas", "Piernas", "Pies a la anchura de la cadera en la plataforma; baja hasta 90° de rodilla sin despegar la espalda baja."],
  ["Zancadas con mancuernas", "Piernas", "Da un paso largo y baja hasta que ambas rodillas formen 90°; empuja con el talón de adelante para regresar."],
  ["Extensión de cuádriceps", "Piernas", "Sentado en la máquina, extiende las rodillas hasta arriba, sostén un segundo y baja lento."],
  ["Curl femoral acostado", "Piernas", "Boca abajo en la máquina, flexiona las rodillas llevando el rodillo hacia los glúteos sin levantar la cadera."],
  ["Elevación de talones de pie", "Piernas", "Sube sobre la punta de los pies lo más alto posible, sostén un segundo y baja hasta estirar la pantorrilla."],
  // Glúteos
  ["Hip thrust con barra", "Glúteos", "Espalda alta apoyada en el banco y barra sobre la cadera; sube la cadera hasta alinear tronco y muslos apretando el glúteo."],
  ["Peso muerto rumano", "Glúteos", "Rodillas ligeramente flexionadas; lleva la cadera atrás bajando la barra pegada a las piernas hasta sentir el femoral."],
  ["Patada de glúteo en polea", "Glúteos", "Con el tobillo en la polea, lleva la pierna hacia atrás sin arquear la espalda baja y regresa controlado."],
  // Hombros
  ["Press militar con barra", "Hombros", "De pie con el abdomen firme, empuja la barra desde la clavícula hasta arriba de la cabeza sin arquear la espalda."],
  ["Elevaciones laterales", "Hombros", "Con los codos ligeramente flexionados, sube las mancuernas a los lados hasta la altura de los hombros."],
  ["Face pull", "Hombros", "Con la cuerda en la polea alta, jala hacia la cara separando las manos y abriendo los codos."],
  // Brazos
  ["Curl de bíceps con barra", "Brazos", "Codos pegados al cuerpo; sube la barra flexionando los codos sin balancear el torso."],
  ["Curl martillo", "Brazos", "Mancuernas con agarre neutro (palmas hacia adentro); flexiona los codos sin mover los hombros."],
  ["Extensión de tríceps en polea", "Brazos", "Codos fijos a los costados; extiende los brazos hacia abajo y regresa hasta 90°."],
  ["Fondos en paralelas", "Brazos", "Baja flexionando los codos hasta unos 90° con el torso recto y empuja hasta extender."],
  // Abdomen
  ["Plancha", "Abdomen", "Apoyado en antebrazos y puntas de los pies, mantén el cuerpo recto y el abdomen apretado el tiempo indicado."],
  ["Crunch abdominal", "Abdomen", "Acostado con rodillas flexionadas, despega los hombros del piso contrayendo el abdomen sin jalar el cuello."],
  ["Elevación de piernas colgado", "Abdomen", "Colgado de la barra, sube las piernas hasta 90° sin balancearte y bájalas lento."],
  // Cuerpo completo
  ["Burpees", "Cuerpo completo", "Baja a sentadilla, lleva los pies atrás a posición de lagartija, regresa y termina con un salto."],
  ["Swing con kettlebell", "Cuerpo completo", "Lleva la cadera atrás y proyéctala al frente con fuerza para subir la pesa a la altura del pecho con brazos relajados."],
];

let creados = 0;
let actualizados = 0;

for (const [nombre, grupoMuscular, instrucciones] of EJERCICIOS) {
  const existente = await prisma.ejercicio.findFirst({ where: { entrenadorId: null, nombre } });
  if (existente) {
    await prisma.ejercicio.update({
      where: { id: existente.id },
      data: { grupoMuscular, instrucciones, archivado: false },
    });
    actualizados++;
  } else {
    await prisma.ejercicio.create({ data: { nombre, grupoMuscular, instrucciones } });
    creados++;
  }
}

const total = await prisma.ejercicio.count({ where: { entrenadorId: null, archivado: false } });
console.log(`Catálogo general: ${creados} creados, ${actualizados} actualizados (${total} en total).`);
await prisma.$disconnect();
