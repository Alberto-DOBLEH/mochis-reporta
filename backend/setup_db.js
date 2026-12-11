const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");
require("dotenv").config();
const { opcionesSsl } = require("./src/config/ssl");

/**
 * Crea (o recrea) la base de datos indicada en DB_NAME.
 *
 *   npm run db:setup                 Borra y recrea la base con datos de prueba.
 *   npm run db:setup -- --sin-datos  Solo esquema y catálogo (producción).
 *   npm run db:migrar                Aplica las migraciones pendientes sin borrar nada.
 *   ... -- --sin-datos --base-existente
 *                                    Carga el esquema en la base DB_NAME sin borrarla
 *                                    ni crearla (proveedores que asignan una base).
 *                                    Se niega si ya tiene tablas.
 *
 * Con NODE_ENV=production se niega a borrar una base existente salvo que se
 * pase --forzar.
 */
const RAIZ = path.join(__dirname, "..");
const args = new Set(process.argv.slice(2));
const sinDatos = args.has("--sin-datos");
const forzar = args.has("--forzar");
const migrar = args.has("--migrar");
const baseExistente = args.has("--base-existente");

const nombreBase = (process.env.DB_NAME || "monitor_servicios_publicos").trim();

if (!/^[A-Za-z0-9_]+$/.test(nombreBase)) {
  console.error(`Nombre de base no válido: ${nombreBase}`);
  process.exit(1);
}

const leerSql = (archivo) => {
  const ruta = path.isAbsolute(archivo) ? archivo : path.join(RAIZ, archivo);
  if (!fs.existsSync(ruta)) throw new Error(`No se encontró ${ruta}`);
  return fs.readFileSync(ruta, "utf8");
};

async function aplicarMigraciones(connection) {
  await connection.query(`USE \`${nombreBase}\``);
  await connection.query(
    `CREATE TABLE IF NOT EXISTS Migracion (
       nombre VARCHAR(120) PRIMARY KEY,
       fecha_aplicada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
     )`,
  );

  const directorio = path.join(__dirname, "migrations");
  const archivos = fs.existsSync(directorio)
    ? fs.readdirSync(directorio).filter((a) => a.endsWith(".sql")).sort()
    : [];
  const [aplicadas] = await connection.query("SELECT nombre FROM Migracion");
  const yaAplicadas = new Set(aplicadas.map((fila) => fila.nombre));

  let total = 0;
  for (const archivo of archivos) {
    if (yaAplicadas.has(archivo)) continue;
    console.log(`Aplicando ${archivo}...`);
    await connection.query(leerSql(path.join(directorio, archivo)));
    await connection.query("INSERT INTO Migracion (nombre) VALUES (?)", [archivo]);
    total += 1;
  }

  console.log(total ? `${total} migración(es) aplicada(s).` : "No hay migraciones pendientes.");
}

/** Marca todas las migraciones como aplicadas: una base nueva ya nace con ellas. */
async function registrarMigraciones(connection) {
  await connection.query(
    `CREATE TABLE IF NOT EXISTS Migracion (
       nombre VARCHAR(120) PRIMARY KEY,
       fecha_aplicada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
     )`,
  );
  const directorio = path.join(__dirname, "migrations");
  if (!fs.existsSync(directorio)) return;
  const archivos = fs.readdirSync(directorio).filter((a) => a.endsWith(".sql"));
  for (const archivo of archivos) {
    await connection.query("INSERT IGNORE INTO Migracion (nombre) VALUES (?)", [archivo]);
  }
}

/** Borra y crea la base DB_NAME (protegido en producción). */
async function recrearBase(connection) {
  const [existentes] = await connection.query(
    "SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME = ?",
    [nombreBase],
  );

  if (existentes.length > 0 && process.env.NODE_ENV === "production" && !forzar) {
    throw new Error(
      `La base '${nombreBase}' ya existe y NODE_ENV=production. ` +
        "Usa --forzar si de verdad quieres borrarla, o --base-existente si el " +
        "proveedor te la asignó vacía.",
    );
  }

  await connection.query(`DROP DATABASE IF EXISTS \`${nombreBase}\``);
  await connection.query(
    `CREATE DATABASE \`${nombreBase}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await connection.query(`USE \`${nombreBase}\``);
}

/** Usa la base DB_NAME sin borrarla ni crearla; debe estar vacía. */
async function usarBaseVacia(connection) {
  const [tablas] = await connection.query(
    "SELECT COUNT(*) AS total FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = ?",
    [nombreBase],
  );

  if (Number(tablas[0].total) > 0) {
    throw new Error(
      `La base '${nombreBase}' ya tiene tablas. Para actualizarla usa: npm run db:migrar`,
    );
  }

  await connection.query(`USE \`${nombreBase}\``);
}

async function runSetup() {
  const dbConfig = {
    host: (process.env.DB_HOST || "127.0.0.1").trim(),
    port: Number(process.env.DB_PORT || 3306),
    user: (process.env.DB_USER || "root").trim(),
    password: (process.env.DB_PASSWORD || "root").trim(),
    multipleStatements: true,
  };

  dbConfig.ssl = opcionesSsl();

  console.log(`Conectando a MySQL/MariaDB en ${dbConfig.host}:${dbConfig.port}...`);

  let connection;

  try {
    connection = await mysql.createConnection(dbConfig);

    if (migrar) {
      await aplicarMigraciones(connection);
      return;
    }

    if (baseExistente) {
      await usarBaseVacia(connection);
    } else {
      await recrearBase(connection);
    }

    console.log("Ejecutando BD.sql...");
    await connection.query(leerSql("BD.sql"));
    await registrarMigraciones(connection);

    if (sinDatos) {
      console.log(`\nBase '${nombreBase}' creada sin datos de prueba.`);
      console.log("Crea el primer administrador con: npm run admin:crear");
      return;
    }

    console.log("Ejecutando datos_prueba.sql...");
    await connection.query(leerSql("datos_prueba.sql"));
    console.log(`\nBase '${nombreBase}' creada con datos de prueba.`);
    console.log("Administrador de prueba: admin@servicios.test / Admin123!");
  } catch (error) {
    console.error("\nError al configurar la base de datos:");
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

runSetup();
