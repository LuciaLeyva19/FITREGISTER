// Requisitos de PWA: HTTPS, manifiesto, service worker y funcionamiento sin conexión
import { test, expect } from "@playwright/test";
import { cuentas, evidencia, iniciarSesion } from "./ayudantes.js";

// Para la captura: pone sobre la página un recuadro (verde si pasó, rojo si falló)
// con lo que verificó la prueba. Se toma la captura ANTES del expect para que también
// quede evidencia cuando la prueba encuentra un defecto.
async function mostrarResultado(page, ok, titulo, lineas) {
  await page.evaluate(
    ({ ok, titulo, lineas }) => {
      const caja = document.createElement("div");
      caja.style.cssText =
        "position:fixed;right:16px;bottom:16px;z-index:99999;max-width:640px;padding:14px 18px;" +
        `background:${ok ? "#0b3d1f" : "#4a0d0d"};color:#fff;` +
        `border:2px solid ${ok ? "#3ddc84" : "#ff5c5c"};border-radius:10px;` +
        "font:14px/1.5 Consolas,monospace;box-shadow:0 6px 24px rgba(0,0,0,.5);white-space:pre-wrap";
      caja.innerHTML =
        `<strong style="font-size:15px">${ok ? "✔" : "✘"} ${titulo}</strong><br>` +
        lineas.map((l) => `• ${l}`).join("<br>") +
        `<br><small style="opacity:.7">Verificado por Playwright · ${new Date().toLocaleString("es-MX")}</small>`;
      document.body.appendChild(caja);
    },
    { ok, titulo, lineas }
  );
}

// Espera a que el service worker esté activo y controlando la página
async function esperarServiceWorker(page) {
  await page.evaluate(() => navigator.serviceWorker.ready);
  if (!(await page.evaluate(() => navigator.serviceWorker.controller))) await page.reload();
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller?.state), { timeout: 30_000 })
    .toBe("activated");
}

// Pregunta al service worker de Angular su estado (página de diagnóstico /ngsw/state)
const estadoDelServiceWorker = (page) =>
  page.evaluate(async () => (await fetch("/ngsw/state")).text());

test.describe("Requisitos de PWA", () => {
  test("PWA-20 · se sirve por HTTPS y el manifiesto es válido", async ({ page, baseURL }) => {
    expect(baseURL.startsWith("https://")).toBe(true);

    await page.goto("/login");
    const href = await page.locator('link[rel="manifest"]').getAttribute("href");
    const respuesta = await page.request.get(new URL(href, baseURL).href);
    expect(respuesta.status()).toBe(200);

    const manifiesto = await respuesta.json();
    expect(manifiesto).toMatchObject({ name: "FITREGISTER", display: "standalone", start_url: "/inicio" });
    const tamanos = manifiesto.icons.map((i) => i.sizes);
    expect(tamanos).toEqual(expect.arrayContaining(["192x192", "512x512"]));

    // Los íconos existen
    for (const icono of manifiesto.icons) {
      expect((await page.request.get(new URL(icono.src, baseURL).href)).status()).toBe(200);
    }

    await mostrarResultado(page, true, "Manifiesto válido", [
      `Sitio servido por HTTPS: ${baseURL}`,
      `name: ${manifiesto.name} · display: ${manifiesto.display}`,
      `start_url: ${manifiesto.start_url} · theme_color: ${manifiesto.theme_color}`,
      `íconos: ${tamanos.join(", ")} (los dos responden 200)`,
    ]);
    await evidencia(page, "PWA-20");
  });

  test("PWA-21 · el service worker se registra y controla la página", async ({ page }) => {
    await page.goto("/login");
    await esperarServiceWorker(page);
    const registro = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      return { script: reg.active.scriptURL, estado: reg.active.state, alcance: reg.scope };
    });
    expect(registro.script).toMatch(/ngsw-worker\.js$/);

    await mostrarResultado(page, true, "Service worker activo", [
      `script: ${registro.script}`,
      `estado: ${registro.estado} · alcance: ${registro.alcance}`,
      "navigator.serviceWorker.controller ≠ null (controla la página)",
    ]);
    await evidencia(page, "PWA-21");
  });

  test("PWA-22 · el service worker guarda la app completa en caché (estado NORMAL)", async ({ page }) => {
    await page.goto("/login");
    await esperarServiceWorker(page);

    // El service worker descarga y verifica (por hash) cada archivo de ngsw.json.
    // Le damos 20 s para terminar (en las pruebas tardó unos 10 s con Render)
    await page.waitForTimeout(20_000);
    const estado = await estadoDelServiceWorker(page);

    const driver = /Driver state: ([^\n]+)/.exec(estado)?.[1] ?? "desconocido";
    const normal = driver.startsWith("NORMAL");
    const causa = /Hash mismatch[^:]*: (\S+): expected (\w+), got (\w+)/.exec(estado);

    // Evidencia: la página de diagnóstico del service worker de Angular
    await page.goto("/ngsw/state");
    await mostrarResultado(
      page,
      normal,
      normal ? "Service worker en estado NORMAL" : "DEFECTO: service worker degradado",
      normal
        ? ["Todos los archivos de ngsw.json se descargaron y su hash coincide"]
        : [
            `Driver state: ${driver.slice(0, 60)}…`,
            causa ? `Archivo: ${causa[1].replace(/^https?:\/\/[^/]+/, "")}` : "",
            causa ? `hash esperado ${causa[2].slice(0, 12)}… · recibido ${causa[3].slice(0, 12)}…` : "",
            "Consecuencia: la PWA no puede abrir sin conexión",
          ].filter(Boolean)
    );
    await evidencia(page, "PWA-22");

    expect(driver, "El service worker de Angular debe quedar en estado NORMAL").toMatch(/^NORMAL/);
  });

  test("PWA-23 · sin internet la aplicación sigue abriendo (caché del service worker)", async ({
    page,
    context,
  }) => {
    await page.goto("/login");
    await esperarServiceWorker(page);
    await page.waitForTimeout(10_000); // Que termine de guardar la app en caché

    await context.setOffline(true);
    const respuesta = await page.reload().catch(() => null);
    const abrio = await page
      .getByRole("heading", { name: "Iniciar sesión" })
      .isVisible({ timeout: 10_000 })
      .catch(() => false);

    await mostrarResultado(
      page,
      abrio,
      abrio ? "Funciona sin conexión" : "DEFECTO: no abre sin conexión",
      [
        "Red del navegador desactivada (context.setOffline(true)) y página recargada",
        `Respuesta del service worker: ${respuesta ? respuesta.status() : "sin respuesta"}`,
        abrio
          ? "La pantalla de inicio de sesión se cargó desde la caché"
          : "La página quedó en blanco: el service worker no sirvió la app desde la caché",
      ]
    );
    await evidencia(page, "PWA-23");
    await context.setOffline(false);

    expect(abrio, "La PWA debe abrir sin conexión").toBe(true);
  });

  test("PWA-24 · avisa al entrenador cuando se pierde la conexión", async ({ page, context }) => {
    await iniciarSesion(page, cuentas().entrenador);
    const indicador = page.locator(".estado-conexion");
    await expect(indicador).toHaveText("Con conexión");

    await context.setOffline(true);
    await expect(indicador).toHaveText("Sin conexión");
    await evidencia(page, "PWA-24");

    await context.setOffline(false);
    await expect(indicador).toHaveText("Con conexión");
  });
});
