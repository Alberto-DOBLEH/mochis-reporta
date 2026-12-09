-- ============================================================================
-- Migración 001 — Reportes anónimos (sin cuenta de ciudadano)
--
-- Para bases creadas con la versión anterior de BD.sql. Una base nueva creada
-- con `npm run db:setup` ya tiene este esquema y no necesita la migración.
--
-- Aplicar:  npm run db:migrar
-- ============================================================================

ALTER TABLE Reporte DROP FOREIGN KEY fk_reporte_usuario;
ALTER TABLE Reporte
  MODIFY id_usuario INT NULL,
  ADD COLUMN id_dispositivo CHAR(64) NULL AFTER id_usuario;
ALTER TABLE Reporte
  ADD CONSTRAINT fk_reporte_usuario
    FOREIGN KEY (id_usuario) REFERENCES Usuario(id_usuario)
    ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX idx_reporte_dispositivo ON Reporte(id_dispositivo, fecha_registro);

ALTER TABLE Reporte_Historial DROP FOREIGN KEY fk_historial_usuario;
ALTER TABLE Reporte_Historial MODIFY id_usuario INT NULL;
ALTER TABLE Reporte_Historial
  ADD CONSTRAINT fk_historial_usuario
    FOREIGN KEY (id_usuario) REFERENCES Usuario(id_usuario)
    ON DELETE SET NULL ON UPDATE CASCADE;

-- Los eventos creados por ciudadanos dejan de apuntar a su cuenta.
UPDATE Reporte_Historial h
  JOIN Usuario u ON u.id_usuario = h.id_usuario
  SET h.id_usuario = NULL
  WHERE u.rol = 'CIUDADANO';

-- Las cuentas de ciudadano dejan de existir; sus reportes quedan anónimos.
DELETE FROM Usuario WHERE rol = 'CIUDADANO';

ALTER TABLE Usuario MODIFY rol ENUM('ADMIN', 'CIUDADANO') NOT NULL DEFAULT 'ADMIN';
