const {
  hacerRequest,
  assert,
  assertEqual,
  seccion,
  login,
} = require("./helpers");
const pool = require("../src/config/db");
const { hashPassword } = require("../src/controllers/authController");

/** Ya no hay registro público: los usuarios de prueba se insertan directo. */
async function crearUsuario({ nombre, correo, password, rol }) {
  const [resultado] = await pool.query(
    "INSERT INTO Usuario (nombre, correo, contrasena, rol, activo) VALUES (?, ?, ?, ?, TRUE)",
    [nombre, correo, await hashPassword(password), rol],
  );
  return resultado.insertId;
}

async function testAuth() {
  const correoPrueba = `prueba.${Date.now()}@servicios.test`;
  const passwordPrueba = "Prueba123!";
  const passwordNueva = "Prueba456!";

  let idPrueba = null;
  let tokenPrueba = null;
  let tokenAdmin = null;

  // ──────────────────────────────────────────────────────────────────────────
  seccion("GEO — Alcance Los Mochis");

  {
    const { status, cuerpo } = await hacerRequest("/geo");
    assertEqual(status, 200, "GET /api/geo responde 200");
    assertEqual(cuerpo.ciudad, "Los Mochis", "El alcance es Los Mochis");
    assert(
      cuerpo.limites && cuerpo.limites.latMin === 25.7,
      "El endpoint devuelve los límites de Los Mochis",
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("LOGIN — Solo administradores");

  {
    const { status, cuerpo } = await login("admin@servicios.test", "Admin123!");
    assertEqual(status, 200, "Login de admin retorna 200");
    assertEqual(cuerpo.success, true, "Login de admin retorna success: true");
    assert(Boolean(cuerpo.token), "Login de admin retorna token");
    assertEqual(cuerpo.usuario?.rol, "ADMIN", "El rol del admin es ADMIN");
    tokenAdmin = cuerpo.token;
  }

  {
    const correoCiudadano = `ciudadano.${Date.now()}@servicios.test`;
    await crearUsuario({
      nombre: "Cuenta heredada",
      correo: correoCiudadano,
      password: passwordPrueba,
      rol: "CIUDADANO",
    });
    const { status, cuerpo } = await login(correoCiudadano, passwordPrueba);
    assertEqual(status, 403, "Una cuenta CIUDADANO ya no puede iniciar sesión");
    assert(!cuerpo.token, "La cuenta CIUDADANO no recibe token");
  }

  {
    const { status, cuerpo } = await login("admin@servicios.test", "incorrecta");
    assertEqual(status, 401, "Contraseña incorrecta retorna 401");
    assertEqual(cuerpo.success, false, "Contraseña incorrecta retorna success: false");
  }

  {
    const { status } = await login("noexiste@servicios.test", "Admin123!");
    assertEqual(status, 401, "Correo inexistente retorna 401");
  }

  {
    const { status } = await hacerRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({ correo: "admin@servicios.test" }),
    });
    assertEqual(status, 400, "Login sin contraseña retorna 400");
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("ME — Sesión actual");

  {
    const { status, cuerpo } = await hacerRequest("/auth/me", {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assertEqual(status, 200, "GET /auth/me con token admin retorna 200");
    assertEqual(cuerpo.usuario?.correo, "admin@servicios.test", "Devuelve el admin autenticado");
  }

  {
    const { status } = await hacerRequest("/auth/me");
    assertEqual(status, 401, "GET /auth/me sin token retorna 401");
  }

  {
    const { status } = await hacerRequest("/auth/me", {
      headers: { Authorization: "Bearer token_invalido" },
    });
    assertEqual(status, 403, "GET /auth/me con token inválido retorna 403");
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("REGISTRO — Eliminado");

  {
    const { status } = await hacerRequest("/auth/registro", {
      method: "POST",
      body: JSON.stringify({
        nombre: "Usuario de Prueba",
        correo: correoPrueba,
        password: passwordPrueba,
      }),
    });
    assertEqual(status, 404, "El registro público ya no existe");
  }

  {
    idPrueba = await crearUsuario({
      nombre: "Administrador de Prueba",
      correo: correoPrueba,
      password: passwordPrueba,
      rol: "ADMIN",
    });
    const { status, cuerpo } = await login(correoPrueba, passwordPrueba);
    assertEqual(status, 200, "Un segundo administrador puede iniciar sesión");
    tokenPrueba = cuerpo.token;
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("ROLES — Rutas de administrador");

  {
    const { status, cuerpo } = await hacerRequest("/admin/ping", {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assertEqual(status, 200, "Admin accede a /admin/ping");
    assertEqual(cuerpo.usuario?.rol, "ADMIN", "La ruta confirma el rol ADMIN");
  }

  {
    const { status } = await hacerRequest("/admin/ping", {
      headers: { "X-Dispositivo": "dispositivo-demo-0000000000000001" },
    });
    assertEqual(status, 401, "Un dispositivo sin sesión no entra a /admin/ping");
  }

  {
    const { status } = await hacerRequest("/admin/ping");
    assertEqual(status, 401, "Sin token, /admin/ping retorna 401");
  }

  {
    const { status, cuerpo } = await hacerRequest("/admin/usuarios", {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assertEqual(status, 200, "Admin puede listar usuarios");
    assert(
      Array.isArray(cuerpo.usuarios) && cuerpo.usuarios.length >= 2,
      "El listado incluye a los usuarios de prueba",
    );
  }

  {
    const { status, cuerpo } = await hacerRequest("/admin/resumen", {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assertEqual(status, 200, "Admin puede consultar el resumen");
    assert(
      cuerpo.usuarios && Number(cuerpo.usuarios.total) >= 2,
      "El resumen incluye el total de usuarios",
    );
    assert(
      Array.isArray(cuerpo.reportes_por_estado),
      "El resumen incluye reportes por estado",
    );
    assert(
      Number.isInteger(cuerpo.reportes_semana) &&
        cuerpo.dispositivos_reportando === 2,
      "El resumen incluye reportes de la semana y dispositivos que reportaron",
    );
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("PERFIL Y CONTRASEÑA");

  {
    const { status, cuerpo } = await hacerRequest("/auth/perfil", {
      method: "PUT",
      headers: { Authorization: `Bearer ${tokenPrueba}` },
      body: JSON.stringify({ nombre: "Usuario Actualizado", telefono: "6681111111" }),
    });
    assertEqual(status, 200, "Actualizar perfil retorna 200");
    assertEqual(cuerpo.usuario?.nombre, "Usuario Actualizado", "El nombre se actualiza");
  }

  {
    const { status, cuerpo } = await hacerRequest("/auth/me", {
      headers: { Authorization: `Bearer ${tokenPrueba}` },
    });
    assertEqual(status, 200, "GET /auth/me después de actualizar retorna 200");
    assertEqual(cuerpo.usuario?.nombre, "Usuario Actualizado", "El cambio de perfil persiste");
  }

  {
    const { status } = await hacerRequest("/auth/password", {
      method: "PUT",
      headers: { Authorization: `Bearer ${tokenPrueba}` },
      body: JSON.stringify({
        password_actual: "incorrecta",
        password_nueva: passwordNueva,
      }),
    });
    assertEqual(status, 401, "Cambio de contraseña con actual incorrecta retorna 401");
  }

  {
    const { status } = await hacerRequest("/auth/password", {
      method: "PUT",
      headers: { Authorization: `Bearer ${tokenPrueba}` },
      body: JSON.stringify({
        password_actual: passwordPrueba,
        password_nueva: passwordNueva,
      }),
    });
    assertEqual(status, 200, "Cambio de contraseña correcto retorna 200");
  }

  {
    const { status } = await login(correoPrueba, passwordPrueba);
    assertEqual(status, 401, "La contraseña anterior ya no funciona");
  }

  {
    const { status, cuerpo } = await login(correoPrueba, passwordNueva);
    assertEqual(status, 200, "La contraseña nueva funciona");
    tokenPrueba = cuerpo.token;
  }

  // ──────────────────────────────────────────────────────────────────────────
  seccion("CONTROL DE USUARIOS — Activar y desactivar");

  {
    const { status } = await hacerRequest(`/admin/usuarios/${idPrueba}/activo`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ activo: false }),
    });
    assertEqual(status, 200, "Admin desactiva a otro administrador");
  }

  {
    const { status } = await login(correoPrueba, passwordNueva);
    assertEqual(status, 403, "Un usuario desactivado no puede iniciar sesión");
  }

  {
    const { status } = await hacerRequest("/auth/me", {
      headers: { Authorization: `Bearer ${tokenPrueba}` },
    });
    assertEqual(status, 401, "Un token de usuario desactivado deja de ser válido");
  }

  {
    const { status } = await hacerRequest(`/admin/usuarios/${idPrueba}/activo`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ activo: true }),
    });
    assertEqual(status, 200, "Admin reactiva al otro administrador");
  }

  {
    const { status } = await login(correoPrueba, passwordNueva);
    assertEqual(status, 200, "El administrador reactivado puede iniciar sesión");
  }

  {
    const { status } = await hacerRequest("/admin/usuarios/1/activo", {
      method: "PUT",
      headers: { Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ activo: false }),
    });
    assertEqual(status, 400, "El admin no puede desactivar su propia cuenta");
  }
}

module.exports = testAuth;
