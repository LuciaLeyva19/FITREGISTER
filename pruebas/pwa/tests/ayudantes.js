import { readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect } from "@playwright/test";

// Cuentas creadas en global-setup.js
export const cuentas = () =>
  JSON.parse(readFileSync(new URL("../.cuentas.json", import.meta.url), "utf8"));

// Guarda una captura de evidencia como evidencias/<ID>.png
// Con EVIDENCIA_SUFIJO=antes se guarda como <ID>-antes.png (para no sobrescribir otra corrida)
const carpeta = new URL("../evidencias/", import.meta.url);
mkdirSync(carpeta, { recursive: true });
const sufijo = process.env.EVIDENCIA_SUFIJO ? `-${process.env.EVIDENCIA_SUFIJO}` : "";
export const evidencia = (page, id, opciones = {}) =>
  page.screenshot({ path: fileURLToPath(new URL(`${id}${sufijo}.png`, carpeta)), ...opciones });

// Inicia sesión desde el formulario y espera el panel de inicio
export async function iniciarSesion(page, { correo, contrasena }) {
  await page.goto("/login");
  await page.getByLabel("Correo electrónico").fill(correo);
  await page.getByLabel("Contraseña", { exact: true }).fill(contrasena);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL(/\/inicio$/);
  await expect(page.getByRole("heading", { name: /Panel del entrenador/ })).toBeVisible();
}
