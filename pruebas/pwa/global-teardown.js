// Se ejecuta UNA vez al final: borra de la base compartida SOLO las cuentas que crearon
// estas pruebas. Usa el script de limpieza de la API (necesita api/.env con DATABASE_URL).
// Si no hay api/.env (por ejemplo, en otra computadora), avisa qué correos quedaron.
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const carpetaApi = fileURLToPath(new URL("../../api/", import.meta.url));

export default async function globalTeardown() {
  const ruta = new URL("./.cuentas.json", import.meta.url);
  if (!existsSync(ruta)) return;

  const cuentas = JSON.parse(readFileSync(ruta, "utf8"));
  const correos = [cuentas.entrenador.correo, cuentas.cliente.correo, cuentas.registro.correo];

  if (!existsSync(join(carpetaApi, ".env"))) {
    console.warn(`\nNo hay api/.env: borra a mano estas cuentas de prueba:\n${correos.join("\n")}`);
    return;
  }

  execFileSync("npx", ["tsx", "tests/limpiar-usuarios-prueba.js", ...correos], {
    cwd: carpetaApi,
    stdio: "inherit",
    shell: true,
  });
}
