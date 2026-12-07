// Navegación entre los módulos del panel del entrenador
import { test, expect } from "@playwright/test";
import { cuentas, evidencia, iniciarSesion } from "./ayudantes.js";

test.describe("Navegación del panel", () => {
  test.beforeEach(async ({ page }) => {
    await iniciarSesion(page, cuentas().entrenador);
  });

  const menu = (page) => page.getByRole("navigation", { name: "Navegación principal" });

  test("PWA-12 · el panel de inicio muestra los indicadores", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Clientes vinculados" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Planes asignados" })).toBeVisible();
    await expect(page.locator("#total-clientes")).toHaveText("0");
    await evidencia(page, "PWA-12");
  });

  test("PWA-13 · módulo Clientes", async ({ page }) => {
    await menu(page).getByRole("link", { name: "Clientes" }).click();
    await expect(page).toHaveURL(/\/clientes$/);
    await expect(page.getByRole("heading", { name: "Clientes", level: 1 })).toBeVisible();
    // La cuenta de prueba es nueva: espera a que termine de cargar la lista (vacía)
    await expect(page.getByText("Aún no hay clientes vinculados.")).toBeVisible();
    await evidencia(page, "PWA-13");
  });

  test("PWA-14 · Invitar cliente muestra el código de vinculación de la API", async ({ page }) => {
    await menu(page).getByRole("link", { name: "Clientes" }).click();
    await page.getByRole("button", { name: "+ Invitar cliente" }).click();
    const codigo = page.locator("#resultado-invitacion");
    if (!(await codigo.isVisible())) {
      await page.getByRole("button", { name: "Obtener código" }).click();
    }
    await expect(codigo).toHaveText(/^\s*[A-Z0-9]{8}\s*$/);
    await evidencia(page, "PWA-14");
  });

  test("PWA-15 · módulo Rutinas", async ({ page }) => {
    await menu(page).getByRole("link", { name: "Rutinas" }).click();
    await expect(page).toHaveURL(/\/rutinas$/);
    await expect(page.getByRole("heading", { name: /Asignar plan/ })).toBeVisible();
    await evidencia(page, "PWA-15");
  });

  test("PWA-16 · módulo Seguimiento", async ({ page }) => {
    await menu(page).getByRole("link", { name: "Seguimiento" }).click();
    await expect(page).toHaveURL(/\/seguimiento$/);
    await expect(page.getByRole("heading", { name: "Seguimiento", level: 1 })).toBeVisible();
    await evidencia(page, "PWA-16");
  });

  test("PWA-17 · página de Plan Pro", async ({ page }) => {
    await menu(page).getByRole("link", { name: "Ver planes →" }).click();
    await expect(page).toHaveURL(/\/plan-pro$/);
    await expect(page.getByRole("heading", { name: /Planes de FITREGISTER/ })).toBeVisible();
    await evidencia(page, "PWA-17");
  });

  test("PWA-18 · recargar (F5) en una ruta interna no da 404", async ({ page }) => {
    await menu(page).getByRole("link", { name: "Clientes" }).click();
    await expect(page).toHaveURL(/\/clientes$/);
    const respuesta = await page.reload();
    expect(respuesta.status()).toBe(200);
    await expect(page).toHaveURL(/\/clientes$/);
    await expect(page.getByRole("heading", { name: "Clientes", level: 1 })).toBeVisible();
    await evidencia(page, "PWA-18");
  });

  test("PWA-19 · en pantalla de celular se usa el menú lateral", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Abrir menú de navegación" }).click();
    const menuMovil = page.getByRole("dialog", { name: "Navegación móvil" });
    await expect(menuMovil).toBeVisible();
    await evidencia(page, "PWA-19");
    await menuMovil.getByRole("link", { name: "Rutinas" }).click();
    await expect(page).toHaveURL(/\/rutinas$/);
  });
});
