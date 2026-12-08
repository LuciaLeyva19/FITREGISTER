// Manda una notificación push de prueba a todos los celulares registrados de un usuario.
// Uso (desde api/):  npm run push:prueba -- correo@ejemplo.com ["Título"] ["Mensaje"]
// Necesita FIREBASE_SERVICE_ACCOUNT en el .env y que la app móvil ya haya registrado el
// celular con POST /dispositivos (inicia sesión en la app con ese usuario).
import "dotenv/config";
import { initializeApp, cert } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { prisma } from "../utils/prisma.js";

const [correo, titulo = "Prueba de FITREGISTER", cuerpo = "Si ves esto, las notificaciones push funcionan 💪"] =
  process.argv.slice(2);

try {
  if (!correo) throw new Error("Falta el correo. Uso: npm run push:prueba -- correo@ejemplo.com");

  const valor = process.env.FIREBASE_SERVICE_ACCOUNT?.trim();
  if (!valor) throw new Error("Falta FIREBASE_SERVICE_ACCOUNT en el .env");

  const usuario = await prisma.usuario.findUnique({
    where: { correo: correo.trim().toLowerCase() },
    include: { dispositivos: true },
  });
  if (!usuario) throw new Error(`No existe un usuario con el correo ${correo}`);
  if (usuario.dispositivos.length === 0) {
    throw new Error(
      `${usuario.nombre} (${usuario.rol}) no tiene celulares registrados. ` +
        "Inicia sesión con esa cuenta en la app móvil para que llame a POST /dispositivos."
    );
  }

  const json = valor.startsWith("{") ? valor : Buffer.from(valor, "base64").toString("utf8");
  const mensajeria = getMessaging(initializeApp({ credential: cert(JSON.parse(json)) }));

  const respuesta = await mensajeria.sendEachForMulticast({
    tokens: usuario.dispositivos.map((d) => d.token),
    notification: { title: titulo, body: cuerpo },
    data: { tipo: "prueba" },
    android: { priority: "high" },
  });

  console.log(`${usuario.nombre} ${usuario.apellidos} (${usuario.rol}): ${usuario.dispositivos.length} celular(es)`);
  respuesta.responses.forEach((r, i) => {
    const d = usuario.dispositivos[i];
    const fin = `…${d.token.slice(-8)}`; // nunca el token completo en pantalla
    console.log(r.success ? `  ✔ ${d.plataforma} ${fin}: enviada` : `  ✘ ${d.plataforma} ${fin}: ${r.error.code}`);
  });
} catch (err) {
  console.error(`✘ ${err.message}`);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
