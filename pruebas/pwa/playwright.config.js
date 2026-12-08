import { defineConfig, devices } from "@playwright/test";

// Pruebas de extremo a extremo de la PWA DESPLEGADA (Render). Se puede apuntar a otra
// dirección con PWA_URL / API_URL (por ejemplo, la PWA corriendo en local).
export const PWA_URL = process.env.PWA_URL || "https://fitregister-pwa.onrender.com";
export const API_URL = process.env.API_URL || "https://fitregister-emau.onrender.com/api/v1";

export default defineConfig({
  testDir: "./tests",
  // Render Free se duerme: la primera petición puede tardar ~50 s
  timeout: 90_000,
  expect: { timeout: 20_000 },
  // Todas las pruebas usan las mismas cuentas de prueba: una a la vez y en orden
  workers: 1,
  fullyParallel: false,
  retries: 0,
  globalSetup: "./global-setup.js",
  globalTeardown: "./global-teardown.js",
  reporter: [["list"], ["html", { open: "never", outputFolder: process.env.EVIDENCIA_SUFIJO ? `reporte-${process.env.EVIDENCIA_SUFIJO}` : "reporte" }]],
  use: {
    baseURL: PWA_URL,
    locale: "es-MX",
    timezoneId: "America/Hermosillo",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 768 } } },
  ],
});
