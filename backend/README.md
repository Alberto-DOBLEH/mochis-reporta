# Backend — API de Mochis Reporta

API REST que gestiona autenticación, roles, reportes ciudadanos, evidencias, historial de
estados, estadísticas y exportación CSV. Es el único componente que habla con MariaDB.

Volver al [README raíz](../README.md).

## Índice

| Sección | Contenido |
|---|---|
| [Propósito](#propósito) | Qué hace y qué no hace este módulo |
| [Stack](#stack) | Dependencias principales |
| [Prerrequisitos](#prerrequisitos) | Herramientas y servicios previos |
| [Instalación](#instalación) | Pasos para replicar el entorno |
| [Variables de entorno](#variables-de-entorno) | `.env` y significado de cada variable |
| [Comandos](#comandos) | Desarrollo, base de datos y pruebas |
| [API](#api) | Grupos de rutas y permisos |
| [Almacenamiento](#almacenamiento) | Evidencias y APK |
| [Estructura](#estructura) | Mapa de carpetas |
| [Pruebas](#pruebas) | Runner y resultado esperado |
| [Solución de problemas](#solución-de-problemas) | Errores frecuentes |

## Propósito

- Expone `/api/auth`, `/api/admin`, `/api/categorias`, `/api/reportes` y `/api/geo`.
- Valida el JWT de los administradores y, para la app, el identificador anónimo del
  teléfono (`X-Dispositivo`, guardado como SHA-256) que define la propiedad de los reportes.
- Aplica el límite geográfico de Los Mochis a nuevas evidencias y coordenadas.
- Persiste evidencias en disco y sirve el APK de la app ciudadana.
- Genera el CSV de reportes con los filtros activos (solo `ADMIN`).

No sirve la web ni la app: esos clientes están en [`frontend/`](../frontend/README.md) y
[`mobile/`](../mobile/README.md).

## Stack

| Dependencia | Uso |
|---|---|
| Node.js 20+ / npm | Entorno de ejecución |
| Express 5 | Servidor HTTP y enrutamiento |
| mysql2 | Conexión a MariaDB |
| bcrypt | Hash de contraseñas |
| jsonwebtoken | Tokens JWT de sesión |
| express-validator | Validación de entradas |
| express-rate-limit | Límite de intentos de login y global |
| helmet / cors / compression | Cabeceras de seguridad, CORS y gzip |
| multer | Recepción de fotos (multipart) |
| dotenv | Carga de `.env` |
| nodemon | Recarga en desarrollo |

## Prerrequisitos

1. Node.js 20+.
2. MariaDB local expuesto en `127.0.0.1:3307`. Desde la raíz:

   ```bash
   podman compose up -d     # o: docker compose up -d
   ```

3. `.env` creado a partir de `.env.example` (ver siguiente sección).

## Instalación

```bash
cd backend
cp .env.example .env       # solo la primera vez
npm install
npm run db:setup           # BD.sql + datos_prueba.sql (borra y recrea DB_NAME)
npm run dev                # http://localhost:3000
```

Comprobación rápida:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/categorias
```

## Variables de entorno

Copia `backend/.env.example` a `backend/.env`. Valores por defecto para desarrollo local:

| Variable | Valor por defecto | Descripción |
|---|---|---|
| `PORT` | `3000` | Puerto HTTP de la API |
| `NODE_ENV` | `development` | `test` se usa en la suite automatizada |
| `DB_HOST` | `127.0.0.1` | Host de MariaDB |
| `DB_PORT` | `3307` | Puerto mapeado por `docker-compose.yml` |
| `DB_USER` | `root` | Usuario de la base |
| `DB_PASSWORD` | `root` | Contraseña de la base |
| `DB_NAME` | `monitor_servicios_publicos` | Nombre de la base |
| `DB_SSL` | `false` | `true` activa TLS (lo exigen casi todas las bases administradas) |
| `DB_SSL_CA` | *(vacía)* | CA en PEM para verificar el certificado del servidor (admite `\n`) |
| `JWT_SECRET` | `cambia_este_secreto_en_produccion` | Secreto de firma; en producción **≥ 32 caracteres** |
| `JWT_EXPIRATION` | `8h` | Vigencia del token |
| `FRONTEND_URL` | `http://localhost:5173` | Orígenes permitidos por CORS (varios separados por comas) |
| `BACKEND_URL` | `http://localhost:3000` | URL pública de la API; base de las URLs de evidencias |
| `TRUST_PROXY` | *(vacía)* | Proxies de confianza; vacía = `1` en producción, ninguno en desarrollo |
| `CLOUDINARY_URL` | *(vacía)* | `cloudinary://<key>:<secret>@<cloud>`; vacía = fotos en disco local |
| `CLOUDINARY_FOLDER` | `mochis-reporta/reportes` | Carpeta de Cloudinary para las evidencias |
| `UPLOADS_DIR` | `backend/uploads/reportes` | Carpeta local de evidencias (sin Cloudinary) |

El frontend desarrollado en Vite usa `http://localhost:5173`. El backend rechaza orígenes
distintos (por ejemplo `http://127.0.0.1:5173`) con `Bloqueado por CORS`.

### Validaciones al arrancar (`src/config/validateEnv.js`)

La API **no arranca** si falta alguna variable de la base de datos o `JWT_SECRET`, o si
`CLOUDINARY_URL` está mal formada. Con `NODE_ENV=production` además exige:

- `JWT_SECRET` de al menos 32 caracteres y distinto del de ejemplo.
- `FRONTEND_URL` y `BACKEND_URL` definidas y con `https://`.
- Avisa (sin detenerse) si falta `CLOUDINARY_URL`, porque el disco del hosting no es permanente.

En producción CORS solo acepta los orígenes de `FRONTEND_URL` (ya no se permite
`localhost` ni cualquier `*.vercel.app`). Ver la [guía de despliegue](../docs/DEPLOY.md).

## Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor con nodemon (recarga al guardar) |
| `npm start` | Servidor sin recarga |
| `npm run db:setup` | Borra y recrea `DB_NAME` con `BD.sql` y `datos_prueba.sql` |
| `npm run db:setup -- --sin-datos` | Solo esquema y catálogo (producción); con `NODE_ENV=production` exige `--forzar` si la base existe |
| `npm run db:setup -- --sin-datos --base-existente` | Carga el esquema en una base ya asignada y vacía, sin `DROP`/`CREATE DATABASE` |
| `npm run db:migrar` | Aplica las migraciones pendientes de `migrations/` sin borrar datos |
| `npm run admin:crear` | Crea un administrador (pide la contraseña sin mostrarla, mínimo 12 caracteres) |
| `npm test` | Unitarias + integración (ver [Pruebas](#pruebas)) |
| `npm run test:unit` | 70 pruebas unitarias, sin base de datos |
| `npm run test:integracion` | 152 pruebas contra una base aparte (`<DB_NAME>_test`) y la API en `:3100` |

## API

### Pública

`GET /health`, `GET /api/geo`, `GET /api/categorias`, `GET /api/reportes`,
`GET /api/reportes/folio/:folio`, `GET /downloads/mochis-reporta.apk`.

### App ciudadana (encabezado `X-Dispositivo`)

No hay cuentas de ciudadano ni registro. La app envía un identificador aleatorio de
32 a 128 caracteres `[A-Za-z0-9_-]`; la API guarda su SHA-256 en `Reporte.id_dispositivo`.

- `POST /api/reportes` (5/min por teléfono, 10/min por IP).
- `GET /api/reportes/mis-reportes`.
- `GET /api/reportes/:id` y `/:id/historial`: el teléfono que lo creó o un admin con token.

### Sesión de administrador (`Authorization: Bearer <token>`)

- `POST /api/auth/login` (solo cuentas `ADMIN`).
- `/api/auth/me`, `PUT /api/auth/perfil`, `PUT /api/auth/password`.

### Solo `ADMIN`

- `/api/admin/ping`, `/api/admin/usuarios`, `PUT /api/admin/usuarios/:id/activo`,
  `/api/admin/resumen`.
- `GET /api/reportes/admin/todos`, `GET /api/reportes/admin/exportar`,
  `GET /api/reportes/estadisticas`, `PATCH /api/reportes/:id/estado`.

La lista completa está en el [README raíz](../README.md#endpoints).

## Almacenamiento

| Ruta | Contenido | Versionado |
|---|---|---|
| `backend/uploads/reportes/` | Evidencias fotográficas generadas en local | No (`.gitignore`) |
| `backend/downloads/mochis-reporta.apk` | APK servido desde el mapa público | No |

`URL_PUBLICA` es `/uploads/reportes` y los archivos se sirven con `express.static`.
Las evidencias usan nombres UUID y se devuelven como URLs absolutas con `BACKEND_URL`.
Con `CLOUDINARY_URL` definida, `guardarEvidencias` sube las fotos a Cloudinary (subida
firmada por API REST, sin dependencias extra) y guarda `secure_url` y `public_id`; si una
de varias fotos falla, borra las que sí se subieron. `eliminarEvidencias` las quita de
Cloudinary al deshacer un reporte fallido.

## Estructura

```text
backend/
├── index.js               # Arranque, CORS, Helmet, rutas, archivos estáticos
├── setup_db.js            # Crea la base (BD.sql + datos_prueba.sql) y aplica migraciones
├── migrations/            # Cambios para bases existentes
├── scripts/crear_admin.js # Alta de administradores
├── .env.example           # Plantilla de variables
├── src/
│   ├── config/            # db, validateEnv, uploads
│   ├── constants/         # geo (Los Mochis), estados y transiciones
│   ├── controllers/       # auth, admin, categorías, reportes
│   ├── middleware/        # JWT, roles, dispositivo, rate limit, errores
│   └── routes/            # authRoutes, adminRoutes, publicRoutes, ...
├── tests/                 # 139 pruebas + runner autocontenido
└── downloads/             # APK local (ignorado)
```

## Pruebas

```bash
cd backend
npm test                  # unitarias + integración
npm run test:unit         # solo unitarias (no necesita MariaDB)
npm run test:integracion  # solo integración
```

**Unitarias** (`tests/unit/`, con `node:test`): ciclo de estados, límites de Los Mochis y
sectores, middlewares (`X-Dispositivo`, JWT, roles, validación, manejo de errores),
almacenamiento de evidencias (local y Cloudinary con `fetch` simulado), `validateEnv`,
CORS, TLS de la base y el manejo de errores en producción.

**Integración** (`tests/*.test.js`). El runner:

1. Recrea la base de pruebas `DB_NAME_TEST` (por defecto `<DB_NAME>_test`); **nunca**
   toca la base de desarrollo y se niega a correr si ambas tienen el mismo nombre.
2. Guarda las evidencias en una carpeta temporal que borra al terminar (`UPLOADS_DIR`).
3. Levanta un backend aislado en `http://localhost:3100` con `NODE_ENV=test`.
4. Ejecuta las suites de servidor/CORS, autenticación y reportes y detiene el servidor.

Resultado esperado: **70 unitarias y 152 de integración, 0 fallos**.

### CI

`.github/workflows/ci.yml` corre en cada pull request y en cada push a `main`:

- **Backend**: unitarias, integración contra un MariaDB 11 de servicio, creación del
  esquema de producción (`--sin-datos`), `db:migrar` idempotente, la protección contra
  borrar una base con `NODE_ENV=production` y un arranque real con `/health`.
- **Frontend**: Vitest y `vite build`.
- **App móvil**: `flutter analyze` y `flutter test`.

## Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:3307` | Contenedor de MariaDB detenido | `podman compose up -d` o `podman start monitor_servicios_db` |
| `Cannot find module 'mysql2/promise'` | Dependencias no instaladas | `npm install` |
| `Error al configurar la base de datos` al probar | Falta `.env` | `cp .env.example .env` |
| `Bloqueado por CORS: http://127.0.0.1:5173` | Origen no permitido | Abre la web en `http://localhost:5173` |
| `429 Too Many Requests` en login | Rate limit de 10 intentos / 15 min | Espera o reinicia nodemon (`touch index.js`) |
| Fotos no cargan | Faltan archivos en `uploads/` o `BACKEND_URL` incorrecto | Revisa `BACKEND_URL` y vuelve a subir evidencias |
