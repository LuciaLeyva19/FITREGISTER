// Acceso a la PWA: rutas protegidas, inicio de sesión, registro y cierre de sesión (CA-09)
import { test, expect } from "@playwright/test";
import { cuentas, evidencia, iniciarSesion } from "./ayudantes.js";

test.describe("Acceso al panel del entrenador", () => {
  test("PWA-01 · sin sesión, una ruta protegida redirige al login", async ({ page }) => {
    await page.goto("/clientes");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
    await evidencia(page, "PWA-01");
  });

  test("PWA-02 · contraseña incorrecta muestra un mensaje y no entra", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo electrónico").fill(cuentas().entrenador.correo);
    await page.getByLabel("Contraseña", { exact: true }).fill("otra12345");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page.getByRole("status")).toHaveText("Correo o contraseña incorrectos.");
    await expect(page).toHaveURL(/\/login$/);
    await evidencia(page, "PWA-02");
  });

  test("PWA-03 · una cuenta de cliente no puede entrar a la PWA", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo electrónico").fill(cuentas().cliente.correo);
    await page.getByLabel("Contraseña", { exact: true }).fill(cuentas().cliente.contrasena);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page.getByRole("status")).toHaveText("Esta aplicación es exclusiva para entrenadores.");
    await expect(page).toHaveURL(/\/login$/);
    await evidencia(page, "PWA-03");
  });

  test("PWA-04 · el botón Mostrar deja ver la contraseña", async ({ page }) => {
    await page.goto("/login");
    const campo = page.getByLabel("Contraseña", { exact: true });
    await campo.fill("Segura123");
    await expect(campo).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Mostrar" }).click();
    await expect(campo).toHaveAttribute("type", "text");
    await evidencia(page, "PWA-04");
  });
});

test.describe("Registro de entrenador", () => {
  const llenar = async (page, { nombre, correo, contrasena, confirmar }) => {
    await page.goto("/registro");
    await page.getByLabel("Nombre completo").fill(nombre);
    await page.getByLabel("Correo electrónico").fill(correo);
    await page.getByLabel("Contraseña", { exact: true }).fill(contrasena);
    await page.getByLabel("Confirmar contraseña").fill(confirmar ?? contrasena);
  };

  test("PWA-05 · pide nombre y al menos un apellido", async ({ page }) => {
    await llenar(page, { nombre: "Ana", correo: cuentas().registro.correo, contrasena: "Segura123" });
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.getByRole("status")).toHaveText("Escribe tu nombre y al menos un apellido.");
    await evidencia(page, "PWA-05");
  });

  test("PWA-06 · las contraseñas deben coincidir", async ({ page }) => {
    await llenar(page, {
      nombre: "Ana López",
      correo: cuentas().registro.correo,
      contrasena: "Segura123",
      confirmar: "Distinta123",
    });
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.getByRole("status")).toHaveText("Las contraseñas deben coincidir.");
    await evidencia(page, "PWA-06");
  });

  test("PWA-07 · con una contraseña de menos de 8 caracteres no se puede enviar", async ({ page }) => {
    await llenar(page, { nombre: "Ana López", correo: cuentas().registro.correo, contrasena: "123" });
    await expect(page.getByRole("button", { name: "Crear cuenta" })).toBeDisabled();
    await evidencia(page, "PWA-07");
  });

  test("PWA-08 · registro correcto lleva al panel del entrenador", async ({ page }) => {
    await llenar(page, {
      nombre: "Prueba E2E Registro",
      correo: cuentas().registro.correo,
      contrasena: cuentas().registro.contrasena,
    });
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page).toHaveURL(/\/inicio$/);
    await expect(page.getByRole("heading", { name: /Panel del entrenador/ })).toBeVisible();
    await evidencia(page, "PWA-08");
  });

  test("PWA-09 · un correo ya registrado se rechaza", async ({ page }) => {
    await llenar(page, {
      nombre: "Ana López",
      correo: cuentas().registro.correo,
      contrasena: "Segura123",
    });
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.getByRole("status")).toHaveText("Este correo electrónico ya está registrado.");
    await evidencia(page, "PWA-09");
  });
});

test.describe("Sesión", () => {
  test("PWA-10 · inicio de sesión correcto muestra el panel con el nombre", async ({ page }) => {
    await iniciarSesion(page, cuentas().entrenador);
    await expect(page.locator("summary.perfil")).toContainText(cuentas().entrenador.nombre);
    await evidencia(page, "PWA-10");
  });

  test("PWA-11 · cerrar sesión regresa al login y protege las rutas", async ({ page }) => {
    await iniciarSesion(page, cuentas().entrenador);
    await page.locator("summary.perfil").click();
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.goto("/inicio");
    await expect(page).toHaveURL(/\/login$/);
    await evidencia(page, "PWA-11");
  });
});
