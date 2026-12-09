# VERIFICATION.md - Informe de Pruebas Técnicas

**Proyecto:** FITREGISTER (App Móvil)
**Fecha:** Diciembre 2026

## 1. Entorno de Pruebas
*   **Dispositivo físico:** Redmi Note 14 (Android 16 / HyperOS 3.0.305)
*   **Modo Debug:** Instalación vía Android Studio (Depuración USB).
*   **Modo Release:** APK firmado (`app-release.apk`).
*   **Backend:** API REST (Node.js/Express) + PostgreSQL (Neon).

## 2. Casos de Prueba, Resultados y Evidencias

| ID | Caso de Prueba | Resultado Esperado | Resultado Obtenido | Evidencia | Estado |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CP-01** | Registro de usuario | Crear usuario en BD y recibir JWT. | Éxito. Redirige a vinculación. | <img width="720" height="1600" alt="image" src="https://github.com/user-attachments/assets/cc4673a3-e330-4d5c-826c-80a342eba343" />
 | **Aprobado** |
| **CP-02** | Login | Acceso a pantalla de Inicio. | Éxito. Muestra "Hola, [nombre]". | <img width="1637" height="527" alt="Captura de pantalla 2026-12-08 211819" src="https://github.com/user-attachments/assets/8d4836e7-c006-469b-80af-948e6c55ad12" />
 | **Aprobado** |
| **CP-03** | Vinculación con entrenador | Cliente vinculado con código. | Éxito. Redirige a cuestionario. | -<img width="720" height="1600" alt="image" src="https://github.com/user-attachments/assets/cfde63b1-6556-470b-9783-cf27947b9586" />
 | **Aprobado** |
| **CP-04** | Llenado de cuestionario | Datos guardados en BD. | Éxito. Visible en la PWA. | -<img width="720" height="1600" alt="image" src="https://github.com/user-attachments/assets/79bbadc0-e049-4209-8c56-0d007472ecc5" />
 | **Aprobado** |
| **CP-05** | Visualización de rutina | Rutina asignada visible. | Éxito. Muestra días y ejercicios. | -<img width="720" height="1600" alt="image" src="https://github.com/user-attachments/assets/2a21860e-61ef-431f-aacc-fb4d528c06f2" />
 | **Aprobado** |
| **CP-06** | Registro de sesión | Pesos y reps guardados. | Éxito. Redirige al Inicio. | <img width="327" height="602" alt="Captura de pantalla 2026-12-08 212045" src="https://github.com/user-attachments/assets/c60203fd-296d-49fd-b5bd-dfb1c89f13c2" />
 | **Aprobado** |
| **CP-07** | Historial | Sesiones anteriores visibles. | Éxito. Muestra la sesión guardada. | <img width="332" height="722" alt="Captura de pantalla 2026-12-08 212132" src="https://github.com/user-attachments/assets/7b5d752a-e5ac-4f9f-b1a6-b406282bf7ae" />
 | **Aprobado** |
| **CP-08** | Seguridad (Token) | Rutas protegidas sin token. | Éxito. `auth.guard` redirige al login. | <img width="1637" height="527" alt="Captura de pantalla 2026-12-08 211819" src="https://github.com/user-attachments/assets/bea631b9-25c4-4e8a-97ef-5ad584c2e784" />
 | **Aprobado** |

## 3. Incidencias y Seguimiento de Correcciones

| Incidencia | Descripción | Estado | Solución Aplicada |
| :--- | :--- | :--- | :--- |
| **INC-01** | Error 500 al guardar sesión. | Resuelto | Reintento por Cold start de Neon. |
| **INC-02** | Error 401 en todas las peticiones. | Resuelto | Cambio de `environment.prod` a `environment` en el interceptor. |
| **INC-03** | Notificaciones Push fallan (404). | Pendiente | Falta configuración de Firebase en el backend (endpoint `/dispositivos`). |

## 4. Pruebas de Integración, Seguridad y Permisos

*   **Integración:** La app consume la API en `http://localhost:4000/api/v1` (endpoints: `POST /auth/login`, `GET /rutinas/activa`, `POST /sesiones`, `POST /cuestionarios`).
*   **Seguridad:** Implementación de JWT. El `auth.interceptor.ts` añade el header `Authorization: Bearer <token>`. El `auth.guard.ts` protege las rutas.
*   **Permisos (`AndroidManifest.xml`):**
    *   `INTERNET`: Para las peticiones HTTP.
    *   `POST_NOTIFICATIONS`: Solicitado en tiempo de ejecución para las push (si se deniega, la app sigue funcionando sin notificaciones).
