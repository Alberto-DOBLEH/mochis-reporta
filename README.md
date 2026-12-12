<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="frontend/public/logo-claro.webp">
  <img src="frontend/public/logo.webp" alt="Logo de Mochis Reporta: pin de ubicación verde con una palmera y las letras MR" width="160">
</picture>

# Mochis Reporta

**Sistema de Monitoreo de Servicios Públicos · Los Mochis, Sinaloa**

*"Tu ciudad te escucha."*

[![CI](https://github.com/Alberto-DOBLEH/mochis-reporta/actions/workflows/ci.yml/badge.svg)](https://github.com/Alberto-DOBLEH/mochis-reporta/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-20+-5FA04E?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Flutter](https://img.shields.io/badge/Flutter-3-02569B?logo=flutter&logoColor=white)
![MariaDB](https://img.shields.io/badge/MariaDB-11-003545?logo=mariadb&logoColor=white)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/capturas/web/panel-resumen-oscuro.png">
  <img src="docs/capturas/web/panel-resumen-claro.png" alt="Panel administrativo de Mochis Reporta: resumen general con reportes por estado" width="900">
</picture>

</div>

Sistema de **reporte ciudadano** y **seguimiento administrativo** de servicios públicos.
Los ciudadanos reportan desde la app Flutter (Android) **sin crear cuenta**; los
administradores gestionan y visualizan los reportes en la web React.

> [!NOTE]
> Todo el proyecto usa **datos de prueba**.

## Índice

- [Capturas](#capturas)
- [Funcionalidades](#funcionalidades)
- [Arquitectura](#arquitectura)
- [Documentación por módulo](#documentación-por-módulo)
- [Arranque rápido](#arranque-rápido)
- [Credenciales de prueba](#credenciales-de-prueba)
- [Verificación](#verificación)
- [Endpoints](#endpoints)
- [Ciclo de vida de un reporte](#ciclo-de-vida-de-un-reporte)
- [Evidencias fotográficas](#evidencias-fotográficas)
- [Alcance geográfico](#alcance-geográfico)
- [APK ciudadano](#apk-ciudadano)
- [Despliegue](#despliegue)
- [Estado del proyecto](#estado-del-proyecto)

## Capturas

### Mapa público (sin sesión)

| Tema claro | Tema oscuro |
|:---:|:---:|
| <img src="docs/capturas/web/mapa-publico-claro.png" alt="Mapa público de reportes en tema claro" width="440"> | <img src="docs/capturas/web/mapa-publico-oscuro.png" alt="Mapa público de reportes en tema oscuro" width="440"> |

### Panel administrativo

| Gestión de reportes | Detalle y cambio de estado |
|:---:|:---:|
| <img src="docs/capturas/web/panel-reportes-claro.png" alt="Tabla de reportes con filtros y mapa" width="440"> | <img src="docs/capturas/web/panel-detalle.png" alt="Detalle de un reporte con evidencias, seguimiento y cambio de estado" width="440"> |
| **Inicio de sesión (solo `ADMIN`)** | **Gestión de reportes — tema oscuro** |
| <img src="docs/capturas/web/login.png" alt="Pantalla de inicio de sesión del administrador" width="440"> | <img src="docs/capturas/web/panel-reportes-oscuro.png" alt="Tabla de reportes en tema oscuro" width="440"> |

<details>
<summary>Resumen general completo (claro y oscuro)</summary>

<br>

<img src="docs/capturas/web/panel-resumen-claro-completo.png" alt="Resumen general completo en tema claro" width="900">

<img src="docs/capturas/web/panel-resumen-oscuro-completo.png" alt="Resumen general completo en tema oscuro" width="900">

</details>

## Funcionalidades

| Ciudadano (app Flutter) | Administrador (web React) |
|---|---|
| Reporta sin cuenta, con GPS y hasta 3 fotos | Panel exclusivo para cuentas `ADMIN` |
| Recibe un **folio** al enviar | Resumen con métricas por estado, categoría y sector |
| Ve **solo sus propios reportes** (“mis reportes”) | Tabla con filtros, paginación y mapa de puntos |
| Consulta cualquier reporte por su folio | Cambio de estado con historial y motivo de rechazo |
| — | Exportación a **CSV** con los filtros activos |
| Mapa público sin sesión | Tema claro / oscuro |

## Arquitectura

```text
 App Flutter (sin cuenta) ─┐
                           ├──► API Express :3000 ──► MariaDB :3307
 Web React (ADMIN) ────────┘          │
   + mapa público sin sesión          └──► /uploads/reportes (evidencias)
                                          /downloads/*.apk (binario local)
```

| Componente | Tecnología | Rol |
|---|---|---|
| `mobile/` | Flutter 3 / Dart | Alta anónima de reportes, GPS, fotos, “mis reportes”, consulta por folio |
| `frontend/` | React 19 + Vite 8 + Leaflet | Panel exclusivo de `ADMIN` y mapa público sin sesión |
| `backend/` | Node.js + Express 5 | JWT de administradores, reportes anónimos, estados, CSV |
| `BD.sql` | MariaDB 11 | Esquema y catálogo (sin datos de prueba) |
| `datos_prueba.sql` | MariaDB 11 | Administrador y reportes de ejemplo, solo desarrollo |
| `backend/migrations/` | SQL | Cambios para bases ya existentes (`npm run db:migrar`) |
| `docker-compose.yml` | MariaDB en `3307` | Base de datos local |

> [!IMPORTANT]
> La web **solo permite `ADMIN`**. Los ciudadanos **no tienen cuenta**: instalan la app y
> reportan. La app genera un identificador anónimo del teléfono (encabezado
> `X-Dispositivo`; la API solo guarda su SHA-256) con el que cada ciudadano ve
> **únicamente sus propios reportes**. Cualquiera puede consultar un reporte con su folio.

## Documentación por módulo

Cada carpeta tiene su propio README con propósito, stack, dependencias, instalación,
variables de entorno, comandos, pruebas, estructura y solución de problemas.

| Módulo | README | Resumen |
|---|---|---|
| `backend/` | [backend/README.md](backend/README.md) | API Node/Express, MariaDB, JWT, roles, evidencias y CSV |
| `frontend/` | [frontend/README.md](frontend/README.md) | Web React admin + mapa público Leaflet, tema claro/oscuro |
| `mobile/` | [mobile/README.md](mobile/README.md) | App Flutter ciudadana, GPS, fotos, APK release |

## Arranque rápido

**Requisitos:** Node.js **20+** y npm · Podman o Docker (para MariaDB) · Flutter **3.x**
(Dart SDK `^3.13.2`) solo si se recompila la app.

```bash
# 1) Base de datos (127.0.0.1:3307, root/root)
podman compose up -d        # o: docker compose up -d

# 2) API
cd backend
cp .env.example .env        # solo la primera vez
npm install
npm run db:setup            # crea la base y carga datos de prueba
                            # (si ya tenías una base anterior: npm run db:migrar)
npm run dev                 # http://localhost:3000

# 3) Web administrativa (en otra terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173

# 4) App ciudadana (opcional, en otra terminal)
cd mobile
flutter pub get
flutter run                 # o: flutter build apk --release
```

> [!TIP]
> Usa **`localhost:5173`**, no `127.0.0.1:5173`: el backend solo permite ese origen CORS.

## Credenciales de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| `ADMIN` | `admin@servicios.test` | `Admin123!` |

Los ciudadanos no tienen credenciales. Los reportes de ejemplo pertenecen a dos
dispositivos de prueba (`dispositivo-demo-0000000000000001` y `…0002`), útiles para
probar la API con el encabezado `X-Dispositivo`.

En producción no se cargan datos de prueba: el administrador se crea con
`npm run admin:crear`. Las credenciales de prueba solo aparecen en la web en modo
desarrollo.

## Verificación

| Comando | Resultado esperado |
|---|---|
| `cd backend && npm test` | **70** unitarias + **152** de integración (usa su propia base `<DB_NAME>_test`) |
| `cd frontend && npm test` | **6/6** pruebas (UX y regresión de rechazo) |
| `cd frontend && npm run build` | Compilación correcta |
| `cd mobile && flutter analyze` | **0 issues** |
| `cd mobile && flutter test` | **7/7** pruebas (incluye layout responsive) |

Las pruebas del backend también corren en **GitHub Actions** (unitarias + integración con
MariaDB) en cada pull request y en cada push a `main`.

## Endpoints

<details>
<summary><strong>Públicos</strong> — 6 rutas</summary>

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Estado de la API y la DB |
| GET | `/api/geo` | Centro, zoom y límites de Los Mochis |
| GET | `/api/categorias` | Catálogo de 9 servicios públicos |
| GET | `/api/reportes` | Puntos activos para el mapa |
| GET | `/api/reportes/folio/:folio` | Estado e historial de un reporte por su folio |
| GET | `/downloads/mochis-reporta.apk` | APK ciudadano (rango HTTP soportado) |

</details>

<details>
<summary><strong>App ciudadana</strong> (encabezado <code>X-Dispositivo</code>, sin cuenta) — 4 rutas</summary>

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/reportes` | Alta (JSON o multipart `fotos`); 5/min por teléfono y 10/min por IP |
| GET | `/api/reportes/mis-reportes` | Solo los reportes creados desde ese teléfono |
| GET | `/api/reportes/:id` | El teléfono que lo creó, o un admin con token |
| GET | `/api/reportes/:id/historial` | El teléfono que lo creó, o un admin con token |

</details>

<details>
<summary><strong>Sesión de administrador</strong> — 4 rutas</summary>

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Login (solo cuentas `ADMIN`) |
| GET | `/api/auth/me` | Sesión actual |
| PUT | `/api/auth/perfil` | Nombre y teléfono |
| PUT | `/api/auth/password` | Cambio de contraseña |

</details>

<details>
<summary><strong>Solo administrador</strong> — 8 rutas</summary>

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/admin/ping` | Verificación de rol |
| GET | `/api/admin/usuarios` | Listado de usuarios |
| PUT | `/api/admin/usuarios/:id/activo` | Activar/desactivar |
| GET | `/api/admin/resumen` | Resumen general |
| GET | `/api/reportes/admin/todos` | Reportes con filtros y paginación |
| GET | `/api/reportes/admin/exportar` | CSV con los filtros activos |
| GET | `/api/reportes/estadisticas` | Métricas por estado/categoría/sector |
| PATCH | `/api/reportes/:id/estado` | Cambio de estado e historial |

</details>

## Ciclo de vida de un reporte

```mermaid
stateDiagram-v2
    direction LR
    [*] --> PENDIENTE
    PENDIENTE --> EN_PROCESO
    PENDIENTE --> RECHAZADO
    EN_PROCESO --> COMPLETADO
    EN_PROCESO --> RECHAZADO
    COMPLETADO --> ARCHIVADO
    RECHAZADO --> [*]
    ARCHIVADO --> [*]
```

- Todo cambio se registra en `Reporte_Historial`.
- `COMPLETADO` y `RECHAZADO` establecen `fecha_cierre`.
- `RECHAZADO` exige un motivo (`motivo_rechazo`) y es definitivo: ya no admite cambios.
- Solo un administrador puede cambiar estados; el ciudadano ve el seguimiento sin los
  nombres del personal municipal.

## Evidencias fotográficas

- Almacenamiento local en `backend/uploads/reportes/` durante desarrollo.
- Se sirven en `/uploads/reportes/<archivo>` con URL absoluta según `BACKEND_URL`.
- Máximo **3 imágenes**, **5 MB** cada una, formatos JPEG/PNG/WebP.
- Nombres aleatorios (UUID); nunca se usa el nombre original.
- `guardarEvidencias` está aislada para sustituirla por Cloudinary en producción.

## Alcance geográfico

| Parámetro | Valor |
|---|---|
| Centro | `25.7904, -108.9858` |
| Zoom inicial | `13` |
| Latitud | `25.70` a `25.88` |
| Longitud | `-109.06` a `-108.91` |

Definido en `backend/src/constants/geo.js` y `mobile/lib/config/app_config.dart`.
El backend rechaza con `400` cualquier reporte fuera de este rectángulo.

## APK ciudadano

El binario **no se versiona**. Se genera en local y se envía por separado a revisión:

```bash
cd mobile
flutter pub get
flutter build apk --release
cd ..
cp mobile/build/app/outputs/flutter-apk/app-release.apk \
   backend/downloads/mochis-reporta.apk
```

Salida: `mobile/build/app/outputs/flutter-apk/app-release.apk`.
`backend/downloads/*.apk` está en `.gitignore`.

Para apuntar a otro backend:

```bash
flutter build apk --release \
  --dart-define=API_BASE_URL=http://192.168.1.10:3000
```

## Despliegue

La guía paso a paso está en **[docs/DEPLOY.md](docs/DEPLOY.md)**: base de datos
administrada, API, web, fotos en Cloudinary, APK con la URL pública y verificación final.

Con `NODE_ENV=production` la API se niega a arrancar si la configuración es insegura
(secreto JWT débil, URLs sin `https://`, CORS sin definir). Las variables están
documentadas en [`backend/.env.example`](backend/.env.example) y
[`frontend/.env.example`](frontend/.env.example).

## Estado del proyecto

- [x] Fase 1 — Base de datos y autenticación
- [x] Fase 2 — Reportes y mapa
- [x] Fase 3 — App Flutter
- [x] Fase 4 — Mapa público y exportación CSV
- [x] Fase 5 — Consistencia visual y accesibilidad
- [x] CI de pruebas del backend en GitHub Actions
- [x] Configuración lista para producción (validaciones, CORS, proxy, Cloudinary)
- [ ] Despliegue en la nube
- [ ] Pruebas en dispositivo real y distribución del APK
- [ ] Notificaciones push
