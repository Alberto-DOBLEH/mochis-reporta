/**
 * Crea un administrador del panel web.
 *
 *   npm run admin:crear
 *
 * Pide nombre, correo y contraseña por consola (la contraseña no se muestra).
 * Para automatizarlo se pueden usar ADMIN_NOMBRE, ADMIN_CORREO y ADMIN_PASSWORD.
 */
const readline = require("readline");
const bcrypt = require("bcrypt");
require("dotenv").config();
const pool = require("../src/config/db");

const SALT_ROUNDS = 12;

function preguntar(texto, { oculto = false } = {}) {
  return new Promise((resolver) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

    if (oculto) {
      rl._writeToOutput = (cadena) => {
        if (cadena.includes(texto)) rl.output.write(cadena);
      };
    }

    rl.question(texto, (respuesta) => {
      rl.close();
      if (oculto) process.stdout.write("\n");
      resolver(respuesta.trim());
    });
  });
}

async function main() {
  const nombre = process.env.ADMIN_NOMBRE || (await preguntar("Nombre: "));
  const correo = (process.env.ADMIN_CORREO || (await preguntar("Correo: "))).toLowerCase();
  const password =
    process.env.ADMIN_PASSWORD || (await preguntar("Contraseña (mín. 12): ", { oculto: true }));

  if (nombre.length < 2) throw new Error("El nombre es demasiado corto.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new Error("El correo no es válido.");
  if (password.length < 12 || password.length > 72) {
    throw new Error("La contraseña debe tener entre 12 y 72 caracteres.");
  }

  const [existentes] = await pool.query("SELECT id_usuario FROM Usuario WHERE correo = ?", [correo]);
  if (existentes.length > 0) throw new Error("Ya existe un usuario con ese correo.");

  const hash = await bcrypt.hash(password, SALT_ROUNDS);
  await pool.query(
    "INSERT INTO Usuario (nombre, correo, contrasena, rol, activo) VALUES (?, ?, ?, 'ADMIN', TRUE)",
    [nombre, correo, hash],
  );

  console.log(`Administrador ${correo} creado.`);
}

main()
  .catch((error) => {
    console.error(`No se pudo crear el administrador: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
