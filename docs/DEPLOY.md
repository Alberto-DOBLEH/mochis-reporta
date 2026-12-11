# Despliegue de Mochis Reporta

Guía para dejar en la nube la **API**, la **web** y la **base de datos**, y compilar el
**APK** apuntando a la API pública. Cada pieza va en un servicio administrado distinto.

```text
APK (Android) ──┐
                ├──► API Node (HTTPS) ──► MySQL/MariaDB administrada (TLS)
Web estática ───┘          └──► Cloudinary (fotos)
```

> [!IMPORTANT]
> El orden importa: la API necesita la URL de la web (CORS), la web necesita la URL de la
> API (se fija al compilar) y el APK también (se fija al compilar). Sigue los pasos en orden.

## Checklist

- [ ] 1. Base de datos creada y con el esquema cargado (sin datos de prueba)
- [ ] 2. Cuenta de Cloudinary y su `CLOUDINARY_URL`
- [ ] 3. API desplegada y `/health` responde `db: connected`
- [ ] 4. Primer administrador creado
- [ ] 5. Web desplegada con `VITE_API_URL`
- [ ] 6. `FRONTEND_URL` de la API ajustada a la URL real de la web
- [ ] 7. APK compilado con la URL pública y publicado
- [ ] 8. Prueba completa (sección [Verificación final](#8-verificación-final))

## 1. Base de datos

Cualquier MySQL 8 / MariaDB administrado sirve (Aiven, Railway, TiDB Cloud, etc.).
Anota host, puerto, usuario, contraseña y nombre de la base. Casi todos exigen TLS:
usa `DB_SSL=true` y, si el proveedor da un certificado CA, ponlo en `DB_SSL_CA`.

Carga el esquema **desde tu computadora**, apuntando a la base remota. Crea
`backend/.env.produccion` (está en `.gitignore`, no se sube):

```bash
NODE_ENV=production
DB_HOST=<host>
DB_PORT=<puerto>
DB_USER=<usuario>
DB_PASSWORD=<contraseña>
DB_NAME=<nombre_base>
DB_SSL=true
```

```bash
cd backend
# El subshell evita que estas variables se queden en tu terminal.
(set -a; source .env.produccion; set +a; npm run db:setup -- --sin-datos)
```

`--sin-datos` carga solo el esquema y el catálogo de 9 categorías. Con
`NODE_ENV=production` el script **se niega a borrar una base existente** salvo con
`--forzar`.

Si el proveedor ya te asignó una base vacía (o no permite `CREATE DATABASE`), pon ese
nombre en `DB_NAME` y usa `--base-existente`: carga el esquema sin borrar ni crear la
base, y se detiene si ya tiene tablas.

```bash
(set -a; source .env.produccion; set +a; npm run db:setup -- --sin-datos --base-existente)
```

Para cambios futuros del esquema: `npm run db:migrar` (nunca borra datos).

## 2. Cloudinary (fotos)

El disco de los hostings de contenedores **se borra al redeployar**, así que las fotos
van a Cloudinary. En el panel de Cloudinary, en *API Keys*, copia el
**API environment variable**, que tiene esta forma:

```text
cloudinary://<api_key>:<api_secret>@<cloud_name>
```

Sin `CLOUDINARY_URL` la API arranca de todos modos, pero avisa en los logs de que las
fotos se guardan en disco y se perderán.

## 3. API (`backend/`)

| Ajuste | Valor |
|---|---|
| Directorio raíz | `backend` |
| Build | `npm ci` |
| Start | `npm start` |
| Node | 20 o superior |
| Health check | `/health` |

Variables de entorno (en el panel del hosting, **no** en un archivo):

| Variable | Valor |
|---|---|
| `NODE_ENV` | `production` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Los del paso 1 |
| `DB_SSL` | `true` |
| `DB_SSL_CA` | Opcional: el certificado CA (se puede pegar en una línea con `\n`) |
| `JWT_SECRET` | Uno nuevo de ≥ 32 caracteres (comando abajo) |
| `JWT_EXPIRATION` | `8h` |
| `BACKEND_URL` | La URL pública de la API, `https://…`, sin `/` final |
| `FRONTEND_URL` | La URL que tendrá la web, `https://…` (se corrige en el paso 6 si cambia) |
| `CLOUDINARY_URL` | La del paso 2 |
| `PORT` | No la pongas: la asigna el hosting |
| `TRUST_PROXY` | Déjala vacía (usa `1`). Solo cámbiala si hay más de un proxy delante |

```bash
# Generar JWT_SECRET
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Si algo está mal, la API **no arranca** y en los logs aparece la lista exacta:

```text
❌ Configuración inválida:
   - JWT_SECRET debe tener al menos 32 caracteres y no ser el de ejemplo (...)
   - BACKEND_URL debe usar https:// en producción
```

Comprueba:

```bash
curl https://<api>/health
# {"status":"ok","db":"connected",...}
```

## 4. Primer administrador

En producción no hay administrador de prueba. Créalo desde tu computadora contra la base
remota:

```bash
cd backend
(set -a; source .env.produccion; set +a; npm run admin:crear)
# Pide nombre, correo y contraseña (mínimo 12 caracteres).
```

## 5. Web (`frontend/`)

Es un sitio estático (rutas con `#`, no necesita reglas de *rewrite*).

| Ajuste | Valor |
|---|---|
| Directorio raíz | `frontend` |
| Build | `npm ci && npm run build` |
| Carpeta publicada | `dist` |

| Variable | Valor |
|---|---|
| `VITE_API_URL` | La URL pública de la API, `https://…`, sin `/` final |
| `VITE_APK_URL` | Opcional: enlace directo al APK (paso 7) |

> [!WARNING]
> Vite incrusta estas variables **al compilar**. Si las cambias, vuelve a desplegar la web.

## 6. Ajustar CORS

Si la URL final de la web no es la que pusiste en `FRONTEND_URL`, corrígela en la API y
reiníciala. Admite varias separadas por comas (por ejemplo, el dominio de producción y
otro de pruebas). En producción **no** se aceptan `localhost` ni otros `*.vercel.app`.

Síntoma de CORS mal configurado: el login de la web falla y en la consola del
navegador aparece `Bloqueado por CORS: https://…`.

## 7. APK

```bash
cd mobile
flutter pub get
flutter build apk --release --dart-define=API_BASE_URL=https://<api>
```

Salida: `mobile/build/app/outputs/flutter-apk/app-release.apk`.

Para la descarga desde el mapa público, la opción más estable es **subirlo como asset de
un Release de GitHub** y poner ese enlace en `VITE_APK_URL` (paso 5), porque el disco de
la API no es permanente:

```bash
cp mobile/build/app/outputs/flutter-apk/app-release.apk mochis-reporta.apk
gh release create v1.0.0 mochis-reporta.apk --title "Mochis Reporta v1.0.0" \
  --notes "APK de la app ciudadana"
# Enlace: https://github.com/<usuario>/<repo>/releases/download/v1.0.0/mochis-reporta.apk
```

> [!NOTE]
> El APK guarda la URL de la API al compilar. Si la URL de la API cambia, hay que
> recompilarlo.

## 8. Verificación final

| Prueba | Resultado esperado |
|---|---|
| `curl https://<api>/health` | `{"status":"ok","db":"connected"}` |
| `curl https://<api>/api/categorias` | 9 categorías |
| Abrir la web → mapa público | Carga el mapa de Los Mochis, sin errores en consola |
| Login en la web con el admin del paso 4 | Entra al panel |
| Instalar el APK y crear un reporte **con foto** | Devuelve un folio |
| Ver ese reporte en el panel | Aparece con la foto (URL `res.cloudinary.com`) |
| Cambiar su estado en el panel | La app lo muestra actualizado en "Mis reportes" |
| Consultar el folio en la app | Muestra estado e historial |
| Redeployar la API y volver a abrir el reporte | La foto sigue ahí |

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| La API no arranca, `Configuración inválida` | Falta o es insegura alguna variable | Corrige lo que indica el log |
| `/health` → `db: disconnected` | Host/puerto/credenciales o TLS | Revisa `DB_*`; prueba `DB_SSL=true` |
| `self-signed certificate` / `unable to verify` | `DB_SSL_CA` incorrecto | Pega el CA correcto o déjalo vacío |
| Login de la web falla por CORS | `FRONTEND_URL` distinta de la URL real | Paso 6 |
| La web llama a `/api/...` de sí misma (404) | Falta `VITE_API_URL` al compilar | Defínela y redeploya la web |
| La app no conecta | APK compilado con otra URL | Recompila con `--dart-define=API_BASE_URL` |
| Reportes con foto devuelven 500 | `CLOUDINARY_URL` inválida o sin cuota | Revisa los logs (`Cloudinary (upload) respondió …`) |
| Todos reciben "Demasiadas peticiones" | Proxy no reconocido | Revisa `TRUST_PROXY` (por defecto `1`) |
