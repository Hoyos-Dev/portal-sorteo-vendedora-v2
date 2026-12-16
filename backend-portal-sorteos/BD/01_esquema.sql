-- =========================================================
-- Esquema del Portal de Sorteos Gane (MariaDB / XAMPP)
-- Solo estructura. Se puede ejecutar más de una vez: no borra datos.
-- Cantidades en NULL = sin límite.
-- =========================================================

CREATE DATABASE IF NOT EXISTS sorteos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE sorteos;

CREATE TABLE IF NOT EXISTS usuarios (
    usuario_id           INT AUTO_INCREMENT PRIMARY KEY,
    nombre_usuario       VARCHAR(50)  NOT NULL,
    hash_contrasena      VARCHAR(255) NOT NULL DEFAULT '' COMMENT 'Vacío = entra solo eligiendo el rol',
    rol                  ENUM('admin', 'auditoria', 'tesoreria', 'sorteos') NOT NULL,
    esta_activo          BOOLEAN  NOT NULL DEFAULT TRUE,
    intentos_fallidos    INT      NOT NULL DEFAULT 0,
    ultimo_inicio_sesion DATETIME NULL,
    fecha_creacion       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_usuarios_nombre (nombre_usuario)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS participantes (
    participante_id INT AUTO_INCREMENT PRIMARY KEY,
    cedula          VARCHAR(20)  NOT NULL,
    nombre_completo VARCHAR(200) NOT NULL,
    fecha_registro  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_participantes_cedula (cedula),
    KEY ix_participantes_nombre (nombre_completo)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS premios (
    premio_id           INT AUTO_INCREMENT PRIMARY KEY,
    nombre_premio       VARCHAR(200) NOT NULL COMMENT 'En los monetarios es el valor: 100000',
    descripcion         TEXT NULL,
    tipo_premio         ENUM('monetario', 'fisico', 'bono') NOT NULL,
    cantidad_disponible INT NULL COMMENT 'Sin reservar. NULL = sin límite',
    esta_activo         BOOLEAN  NOT NULL DEFAULT TRUE,
    fecha_creacion      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_premios_nombre (nombre_premio),
    CONSTRAINT ck_premios_cantidad CHECK (cantidad_disponible >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bases_participantes (
    base_id             INT AUTO_INCREMENT PRIMARY KEY,
    nombre_base         VARCHAR(200) NOT NULL,
    descripcion         TEXT NULL,
    total_participantes INT NOT NULL DEFAULT 0 COMMENT 'Filas de participantes_base; lo actualiza la carga',
    usuario_creador_id  INT NULL,
    fecha_creacion      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE KEY uq_bases_nombre (nombre_base),
    CONSTRAINT fk_bases_usuario FOREIGN KEY (usuario_creador_id) REFERENCES usuarios (usuario_id)
) ENGINE=InnoDB;

-- Cada fila es una oportunidad de ganar: la misma persona puede estar varias veces en una base
CREATE TABLE IF NOT EXISTS participantes_base (
    participante_base_id INT AUTO_INCREMENT PRIMARY KEY,
    base_id              INT NOT NULL,
    participante_id      INT NOT NULL,
    fecha_asignacion     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    KEY ix_participantes_base (base_id, participante_id),
    KEY ix_participantes_base_persona (participante_id),
    CONSTRAINT fk_participantes_base_base FOREIGN KEY (base_id)
        REFERENCES bases_participantes (base_id) ON DELETE CASCADE,
    CONSTRAINT fk_participantes_base_persona FOREIGN KEY (participante_id)
        REFERENCES participantes (participante_id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS sorteos (
    sorteo_id             INT AUTO_INCREMENT PRIMARY KEY,
    nombre_sorteo         VARCHAR(200) NOT NULL,
    premio_id             INT NOT NULL,
    base_participantes_id INT NULL COMMENT 'NULL = todos los participantes',
    tipo_criterio         ENUM('por_nombre', 'manual_espontaneo') NOT NULL DEFAULT 'por_nombre',
    criterio_sorteo       TEXT NULL COMMENT 'Descripción opcional',
    mostrar_ganadores     INT NOT NULL DEFAULT 1 COMMENT 'Ganadores por jugada',
    maximo_ganadores      INT NULL COMMENT 'Premios reservados. NULL = sin límite',
    numero_evento         INT NULL COMMENT 'Número para cambiar de sorteo en el juego',
    estado_sorteo         ENUM('activo', 'finalizado', 'cancelado') NOT NULL DEFAULT 'activo',
    usuario_creador_id    INT NULL,
    fecha_creacion        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_ejecucion       DATETIME NULL,
    -- Solo tiene valor en los activos: así la BD impide dos sorteos activos con el mismo número
    numero_evento_activo  INT AS (IF(estado_sorteo = 'activo', numero_evento, NULL)) PERSISTENT,

    UNIQUE KEY uq_sorteos_numero_activo (numero_evento_activo),
    KEY ix_sorteos_premio (premio_id),
    KEY ix_sorteos_base (base_participantes_id),
    CONSTRAINT fk_sorteos_premio FOREIGN KEY (premio_id) REFERENCES premios (premio_id),
    CONSTRAINT fk_sorteos_base FOREIGN KEY (base_participantes_id) REFERENCES bases_participantes (base_id),
    CONSTRAINT fk_sorteos_usuario FOREIGN KEY (usuario_creador_id) REFERENCES usuarios (usuario_id),
    CONSTRAINT ck_sorteos_ganadores CHECK (mostrar_ganadores >= 1 AND mostrar_ganadores <= maximo_ganadores)
) ENGINE=InnoDB;

-- Estados: en_proceso -> aprobado -> pagado. Los bonos nacen pagados, sin fechas de aprobación ni pago
CREATE TABLE IF NOT EXISTS ganadores (
    ganador_id           INT AUTO_INCREMENT PRIMARY KEY,
    sorteo_id            INT NOT NULL,
    participante_id      INT NOT NULL,
    estado_proceso       ENUM('en_proceso', 'aprobado', 'pagado') NOT NULL DEFAULT 'en_proceso',
    valor_premio         DECIMAL(15, 2) NULL,
    fecha_ganador        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_aprobacion     DATETIME NULL,
    usuario_aprobador_id INT NULL,
    fecha_pago           DATETIME NULL,
    usuario_pagador_id   INT NULL,
    metodo_pago          VARCHAR(50)  NULL,
    numero_comprobante   VARCHAR(100) NULL,

    UNIQUE KEY uq_ganadores_sorteo_persona (sorteo_id, participante_id),
    KEY ix_ganadores_persona (participante_id),
    KEY ix_ganadores_fecha (fecha_ganador),
    CONSTRAINT fk_ganadores_sorteo FOREIGN KEY (sorteo_id) REFERENCES sorteos (sorteo_id) ON DELETE CASCADE,
    CONSTRAINT fk_ganadores_persona FOREIGN KEY (participante_id) REFERENCES participantes (participante_id),
    CONSTRAINT fk_ganadores_aprobador FOREIGN KEY (usuario_aprobador_id) REFERENCES usuarios (usuario_id),
    CONSTRAINT fk_ganadores_pagador FOREIGN KEY (usuario_pagador_id) REFERENCES usuarios (usuario_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS historial_estados (
    historial_id    INT AUTO_INCREMENT PRIMARY KEY,
    ganador_id      INT NOT NULL,
    estado_anterior ENUM('en_proceso', 'aprobado', 'pagado') NOT NULL,
    estado_nuevo    ENUM('en_proceso', 'aprobado', 'pagado') NOT NULL,
    usuario_id      INT NULL,
    observaciones   TEXT NULL,
    fecha_cambio    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    KEY ix_historial_ganador (ganador_id),
    CONSTRAINT fk_historial_ganador FOREIGN KEY (ganador_id) REFERENCES ganadores (ganador_id) ON DELETE CASCADE,
    CONSTRAINT fk_historial_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (usuario_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS excluidos_sorteo (
    excluido_id         INT AUTO_INCREMENT PRIMARY KEY,
    sorteo_id           INT NOT NULL,
    participante_id     INT NOT NULL,
    esta_excluido       BOOLEAN  NOT NULL DEFAULT TRUE COMMENT '1 = no puede salir en el sorteo, 0 = vuelve a participar',
    fecha_exclusion     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_actualizacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE KEY uq_excluidos_sorteo_persona (sorteo_id, participante_id),
    KEY ix_excluidos_persona (participante_id),
    CONSTRAINT fk_excluidos_sorteo FOREIGN KEY (sorteo_id) REFERENCES sorteos (sorteo_id) ON DELETE CASCADE,
    CONSTRAINT fk_excluidos_persona FOREIGN KEY (participante_id)
        REFERENCES participantes (participante_id) ON DELETE CASCADE
) ENGINE=InnoDB;
