// Notificaciones push a la app móvil con Firebase Cloud Messaging (FCM).
// La credencial es la cuenta de servicio de Firebase en FIREBASE_SERVICE_ACCOUNT (el JSON
// completo, de preferencia en base64 para que quepa en una línea). Sin ella las push se
// desactivan sin error: así corren las pruebas y el desarrollo local.
import { initializeApp, cert } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { prisma } from "./prisma.js";
import { logger } from "./logger.js";

let mensajeria; // undefined = no se ha intentado, null = desactivada

function obtenerMensajeria() {
  if (mensajeria !== undefined) return mensajeria;

  const valor = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!valor) {
    mensajeria = null;
    return null;
  }

  try {
    const json = valor.startsWith("{") ? valor : Buffer.from(valor, "base64").toString("utf8");
    const app = initializeApp({ credential: cert(JSON.parse(json)) }, "fitregister");
    mensajeria = getMessaging(app);
  } catch (err) {
    // Solo el mensaje: nunca registrar el contenido de la credencial
    logger.error({ motivo: err.message }, "FIREBASE_SERVICE_ACCOUNT no es válida; push desactivadas");
    mensajeria = null;
  }
  return mensajeria;
}

// Tokens que Firebase ya no reconoce (app desinstalada, token renovado): se borran
const TOKENS_INVALIDOS = new Set([
  "messaging/registration-token-not-registered",
  "messaging/invalid-registration-token",
]);

const LOTE = 500; // máximo de tokens por envío que acepta FCM

async function enviar(m, whereDispositivos, { titulo, cuerpo, datos }) {
  const dispositivos = await prisma.dispositivo.findMany({ where: whereDispositivos, select: { token: true } });
  if (dispositivos.length === 0) return;

  // En FCM los valores de `data` deben ser texto
  const data = Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, String(v)]));
  const tokens = dispositivos.map((d) => d.token);

  for (let i = 0; i < tokens.length; i += LOTE) {
    const lote = tokens.slice(i, i + LOTE);
    const respuesta = await m.sendEachForMulticast({
      tokens: lote,
      notification: { title: titulo, body: cuerpo },
      data,
      android: { priority: "high" },
    });

    const invalidos = lote.filter((_, j) => TOKENS_INVALIDOS.has(respuesta.responses[j].error?.code));
    if (invalidos.length > 0) {
      await prisma.dispositivo.deleteMany({ where: { token: { in: invalidos } } });
    }
    logger.info(
      { tipo: data.tipo, enviadas: respuesta.successCount, fallidas: respuesta.failureCount, tokensBorrados: invalidos.length },
      "Push enviadas"
    );
  }
}

// Manda una push a todos los celulares de esos clientes (ids de `clientes`, no de usuarios).
// No se espera ni lanza error: una push que falla nunca debe tumbar la petición que la generó.
export function notificarClientes(clienteIds, { titulo, cuerpo, datos = {} }) {
  const ids = clienteIds.filter(Boolean);
  const m = obtenerMensajeria();
  if (!m || ids.length === 0) return;

  enviar(m, { usuario: { cliente: { id: { in: ids } } } }, { titulo, cuerpo, datos }).catch((err) =>
    logger.error({ motivo: err.message, tipo: datos.tipo }, "No se pudieron enviar las push")
  );
}

// Recorta textos largos para el cuerpo de la notificación
export const recortar = (texto, max = 150) => (texto.length > max ? `${texto.slice(0, max - 1)}…` : texto);
