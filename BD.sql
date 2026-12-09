-- ============================================================================
-- Mochis Reporta — Sistema de Monitoreo de Servicios Públicos
-- Esquema y catálogo de servicios (sin datos de prueba).
--
-- No crea ni borra la base: se ejecuta sobre la base ya seleccionada.
-- Desarrollo:  npm run db:setup              (esquema + datos_prueba.sql)
-- Producción:  npm run db:setup -- --sin-datos   y luego  npm run admin:crear
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Usuarios y roles
-- ----------------------------------------------------------------------------
CREATE TABLE Usuario (
  id_usuario INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  correo VARCHAR(150) NOT NULL UNIQUE,
  contrasena VARCHAR(255) NOT NULL,
  telefono VARCHAR(20) NULL,
  rol ENUM('ADMIN', 'CIUDADANO') NOT NULL DEFAULT 'ADMIN',
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ultimo_acceso DATETIME NULL
);

CREATE INDEX idx_usuario_rol ON Usuario(rol);
CREATE INDEX idx_usuario_activo ON Usuario(activo);

-- ----------------------------------------------------------------------------
-- 2. Categorías de servicios públicos
-- ----------------------------------------------------------------------------
CREATE TABLE Categoria_Servicio (
  id_categoria INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(80) NOT NULL,
  descripcion VARCHAR(255) NULL,
  icono VARCHAR(50) NULL,
  color VARCHAR(20) NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE INDEX idx_categoria_activo ON Categoria_Servicio(activo);

-- ----------------------------------------------------------------------------
-- 3. Reportes
-- ----------------------------------------------------------------------------
CREATE TABLE Reporte (
  id_reporte INT AUTO_INCREMENT PRIMARY KEY,
  folio VARCHAR(20) NOT NULL UNIQUE,
  -- Reportes anónimos: el ciudadano se identifica por el hash SHA-256 del
  -- identificador aleatorio que genera la app. id_usuario queda para reportes
  -- creados por un usuario del sistema (opcional).
  id_usuario INT NULL,
  id_dispositivo CHAR(64) NULL,
  id_categoria INT NOT NULL,
  titulo VARCHAR(120) NOT NULL,
  descripcion TEXT NULL,
  latitud DECIMAL(10, 8) NOT NULL,
  longitud DECIMAL(11, 8) NOT NULL,
  direccion_referencia VARCHAR(255) NULL,
  estado ENUM('PENDIENTE', 'EN_PROCESO', 'COMPLETADO', 'RECHAZADO', 'ARCHIVADO')
    NOT NULL DEFAULT 'PENDIENTE',
  prioridad ENUM('BAJA', 'MEDIA', 'ALTA') NOT NULL DEFAULT 'MEDIA',
  id_admin_asignado INT NULL,
  fecha_registro DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  fecha_cierre DATETIME NULL,
  motivo_rechazo TEXT NULL,
  CONSTRAINT fk_reporte_usuario
    FOREIGN KEY (id_usuario) REFERENCES Usuario(id_usuario)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_reporte_categoria
    FOREIGN KEY (id_categoria) REFERENCES Categoria_Servicio(id_categoria)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_reporte_admin
    FOREIGN KEY (id_admin_asignado) REFERENCES Usuario(id_usuario)
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX idx_reporte_estado ON Reporte(estado);
CREATE INDEX idx_reporte_categoria ON Reporte(id_categoria);
CREATE INDEX idx_reporte_usuario ON Reporte(id_usuario);
CREATE INDEX idx_reporte_fecha ON Reporte(fecha_registro);
CREATE INDEX idx_reporte_estado_fecha ON Reporte(estado, fecha_registro);
CREATE INDEX idx_reporte_usuario_estado ON Reporte(id_usuario, estado);
CREATE INDEX idx_reporte_dispositivo ON Reporte(id_dispositivo, fecha_registro);

-- ----------------------------------------------------------------------------
-- 4. Evidencias fotográficas
-- ----------------------------------------------------------------------------
CREATE TABLE Reporte_Evidencia (
  id_evidencia INT AUTO_INCREMENT PRIMARY KEY,
  id_reporte INT NOT NULL,
  url VARCHAR(500) NOT NULL,
  public_id VARCHAR(255) NULL,
  fecha_subida DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_evidencia_reporte
    FOREIGN KEY (id_reporte) REFERENCES Reporte(id_reporte)
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX idx_evidencia_reporte ON Reporte_Evidencia(id_reporte);

-- ----------------------------------------------------------------------------
-- 5. Historial de estados
-- ----------------------------------------------------------------------------
CREATE TABLE Reporte_Historial (
  id_historial INT AUTO_INCREMENT PRIMARY KEY,
  id_reporte INT NOT NULL,
  estado_anterior VARCHAR(20) NULL,
  estado_nuevo VARCHAR(20) NOT NULL,
  comentario TEXT NULL,
  -- NULL cuando el cambio lo hace el ciudadano desde la app (creación).
  id_usuario INT NULL,
  fecha_cambio DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_historial_reporte
    FOREIGN KEY (id_reporte) REFERENCES Reporte(id_reporte)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_historial_usuario
    FOREIGN KEY (id_usuario) REFERENCES Usuario(id_usuario)
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX idx_historial_reporte ON Reporte_Historial(id_reporte, fecha_cambio);

-- ----------------------------------------------------------------------------
-- 6. Catálogo de servicios públicos
-- ----------------------------------------------------------------------------
INSERT INTO Categoria_Servicio (id_categoria, nombre, descripcion, icono, color) VALUES
(1, 'Alumbrado público', 'Postes, luminarias y cableado', 'lightbulb', '#EAB308'),
(2, 'Baches y pavimento', 'Baches, banquetas y pavimento dañado', 'construction', '#F97316'),
(3, 'Alcantarillado y drenaje', 'Drenaje tapado, fugas de aguas negras', 'water_damage', '#0D9488'),
(4, 'Fuga de agua potable', 'Fugas en tuberías y medidores', 'water_drop', '#0EA5E9'),
(5, 'Basura y limpieza', 'Basura acumulada y falta de recolección', 'delete', '#16A34A'),
(6, 'Parques y jardines', 'Áreas verdes, juegos y mobiliario de parque', 'park', '#22C55E'),
(7, 'Señalización y semáforos', 'Señales, semáforos y pintura vial', 'traffic', '#8B5CF6'),
(8, 'Mobiliario urbano', 'Bancas, paradas, contenedores y otros', 'chair', '#64748B'),
(9, 'Otros', 'Fallas que no encajan en otra categoría', 'report', '#94A3B8');
