# Mochis Reporta — Los Mochis, Sinaloa

> *"Tu ciudad te escucha."* · Sistema de Monitoreo de Servicios Públicos

Sistema de **reporte ciudadano** y **seguimiento administrativo** de servicios públicos.
Los ciudadanos reportan desde la app Flutter (Android); los administradores gestionan y
visualizan los reportes en la web React. Todo el proyecto usa **datos de prueba**.

## Índice — lectura rápida

| Sección | Contenido |
|---|---|
| [Documentación por módulo](#documentación-por-módulo) | Enlaces directos a los README de `backend/`, `frontend/` y `mobile/` |
| [Arquitectura](#arquitectura) | Componentes, puertos y flujo de datos |
| [Requisitos](#requisitos) | Versiones y herramientas necesarias |
| [Arranque rápido](#arranque-rápido) | Orden exacto para levantar todo en local |
| [Credenciales de prueba](#credenciales-de-prueba) | Administrador de prueba y dispositivos demo |
| [Verificación](#verificación) | Comandos y resultados esperados |
| [Endpoints](#endpoints) | API pública, autenticada y solo administrador |
| [Ciclo de vida de un reporte](#ciclo-de-vida-de-un-reporte) | Transiciones de estado permitidas |
| [APK ciudadano](#apk-ciudadano) | Cómo generarlo y dónde colocarlo |
| [Estado del proyecto](#estado-del-proyecto) | Fases completadas y trabajo opcional |

## Documentación por módulo

Cada carpeta tiene su propio README con propósito, stack, dependencias, instalación,
variables de entorno, comandos, pruebas, estructura y solución de problemas:

| Módulo | README | Resumen |
|---|---|---|
| `backend/` | [backend/README.md](backend/README.md) | API Node/Express, MariaDB, JWT, roles, evidencias y CSV |
| `frontend/` | [frontend/README.md](frontend/README.md) | Web React admin + mapa público Leaflet, tema claro/oscuro |
| `mobile/` | [mobile/README.md](mobile/README.md) | App Flutter ciudadana, GPS, fotos, APK release |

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

> La web **solo permite `ADMIN`**. Los ciudadanos **no tienen cuenta**: instalan la app y
> reportan. La app genera un identificador anónimo del teléfono (encabezado
> `X-Dispositivo`; la API solo guarda su SHA-256) con el que cada ciudadano ve
> **únicamente sus propios reportes**. Cualquiera puede consultar un reporte con su folio.

## Requisitos

- Node.js **20+** y npm.
- Podman o Docker (para el contenedor de MariaDB).
- Flutter **3.x** (Dart SDK `^3.13.2`) solo si se recompila la app.

## Arranque rápido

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

Usa **`localhost:5173`**, no `127.0.0.1:5173`: el backend solo permite ese origen CORS.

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
| `cd backend && npm test` | **139/139** pruebas (usa su propia base `<DB_NAME>_test`) |
| `cd frontend && npm test` | **6/6** pruebas (UX y regresión de rechazo) |
| `cd frontend && npm run build` | Compilación correcta |
| `cd mobile && flutter analyze` | **0 issues** |
| `cd mobile && flutter test` | **7/7** pruebas (incluye layout responsive) |

## Endpoints

### Públicos

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/health` | Estado de la API y la DB |
| GET | `/api/geo` | Centro, zoom y límites de Los Mochis |
| GET | `/api/categorias` | Catálogo de 9 servicios públicos |
| GET | `/api/reportes` | Puntos activos para el mapa |
| GET | `/api/reportes/folio/:folio` | Estado e historial de un reporte por su folio |
| GET | `/downloads/mochis-reporta.apk` | APK ciudadano (rango HTTP soportado) |

### App ciudadana (encabezado `X-Dispositivo`, sin cuenta)

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/reportes` | Alta (JSON o multipart `fotos`); 5/min por teléfono y 10/min por IP |
| GET | `/api/reportes/mis-reportes` | Solo los reportes creados desde ese teléfono |
| GET | `/api/reportes/:id` | El teléfono que lo creó, o un admin con token |
| GET | `/api/reportes/:id/historial` | El teléfono que lo creó, o un admin con token |

### Sesión de administrador

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Login (solo cuentas `ADMIN`) |
| GET | `/api/auth/me` | Sesión actual |
| PUT | `/api/auth/perfil` | Nombre y teléfono |
| PUT | `/api/auth/password` | Cambio de contraseña |

### Solo administrador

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

## Ciclo de vida de un reporte

```text
PENDIENTE ──→ EN_PROCESO ──→ COMPLETADO ──→ ARCHIVADO
    │              │
    └──────────────┴──────→ RECHAZADO ──→ ARCHIVADO
```

- Todo cambio se registra en `Reporte_Historial`.
- `COMPLETADO` y `RECHAZADO` establecen `fecha_cierre`.
- `RECHAZADO` exige un motivo (`motivo_rechazo`).
- Solo un administrador puede cambiar estados; el ciudadano ve el seguimiento sin los
  nombres del personal municipal.

## Evidencias fotográficas

- Almacenamiento local en `backend/uploads/reportes/` durante desarrollo.
- Se sirven en `/uploads/reportes/<archivo>` con URL absoluta según `BACKEND_URL`.
- Máximo 3 imágenes, 5 MB cada una, formatos JPEG/PNG/WebP.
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

## Estado del proyecto

Fases **1 a 5 completadas**: base de datos y autenticación, reportes y mapa,
app Flutter, mapa público/CSV y consistencia visual + accesibilidad.

Mejoras opcionales pendientes (Fase 6 del plan maestro): Cloudinary en producción,
despliegue cloud, pruebas en dispositivo real/distribución del APK y notificaciones push.
