// Se ejecuta UNA vez antes de todas las pruebas:
// 1) despierta la API y la PWA (Render Free se duerme)
// 2) crea por la API las cuentas de prueba que usan las pruebas (correos "test_e2e_...")
import { writeFileSync } from "node:fs";
import { PWA_URL, API_URL } from "./playwright.config.js";

const CONTRASENA = "Segura123";

async function despertar(url) {
  for (let intento = 1; intento <= 6; intento++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
      if (res.ok) return;
    } catch {
      // Sigue intentando
    }
  }
  throw new Error(`No respondió ${url}`);
}

async function registrar(alias, rol, sufijo) {
  const datos = {
    nombre: "Prueba",
    apellidos: `E2E ${alias}`,
    correo: `test_e2e_${alias}_${sufijo}@prueba.com`,
    contrasena: CONTRASENA,
    rol,
  };
  const res = await fetch(`${API_URL}/auth/registro`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });
  if (res.status !== 201) throw new Error(`No se pudo crear ${alias}: ${res.status}`);
  return { correo: datos.correo, contrasena: CONTRASENA, nombre: datos.nombre };
}

export default async function globalSetup() {
  await Promise.all([despertar(`${API_URL}/salud`), despertar(PWA_URL)]);

  const sufijo = `${Date.now()}`;
  const cuentas = {
    sufijo,
    entrenador: await registrar("entrenador", "entrenador", sufijo),
    cliente: await registrar("cliente", "cliente", sufijo),
    // Esta la crea la prueba de registro desde el formulario
    registro: { correo: `test_e2e_registro_${sufijo}@prueba.com`, contrasena: CONTRASENA },
  };
  writeFileSync(new URL("./.cuentas.json", import.meta.url), JSON.stringify(cuentas, null, 2));
}
