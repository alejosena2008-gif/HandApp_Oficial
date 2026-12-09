-- ============================================================================
-- Base de Datos Oficial de HandApp (MySQL / MariaDB - XAMPP)
-- Esquema compatible con Spring Boot (JPA) y Django (handapp_django)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `handapp`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `handapp`;

-- ----------------------------------------------------------------------------
-- 1. Tabla de Usuarios
-- Reglas de dominio:
--   *@handapp.com    -> ADMINISTRADOR (acceso a /admin/panel)
--   *@editorhand.com -> EDITOR        (acceso a /editor/panel)
--   Otros dominios   -> ESTUDIANTE    (acceso a lecciones y traductor)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `usuarios` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `nombre` VARCHAR(100) NOT NULL,
    `correo` VARCHAR(150) NOT NULL UNIQUE,
    `contrasena` VARCHAR(255) NOT NULL,
    `rol` ENUM('ADMINISTRADOR', 'EDITOR', 'ESTUDIANTE') NOT NULL DEFAULT 'ESTUDIANTE',
    `foto_url` VARCHAR(255) DEFAULT NULL,
    `racha_actual` INT NOT NULL DEFAULT 0,
    `racha_maxima` INT NOT NULL DEFAULT 0,
    `ultima_fecha_racha` DATE DEFAULT NULL,
    `xp_total` INT NOT NULL DEFAULT 0,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- 1.1 Tabla de Actividad Diaria para Rachas de Estudio
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `actividad_racha` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `usuario_id` BIGINT NOT NULL,
    `fecha` DATE NOT NULL,
    `lecciones_dia` INT NOT NULL DEFAULT 1,
    `xp_dia` INT NOT NULL DEFAULT 0,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_usuario_fecha` (`usuario_id`, `fecha`),
    CONSTRAINT `fk_actividad_racha_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- 2. Tabla de Lecciones LSC
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `lecciones` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `titulo` VARCHAR(150) NOT NULL,
    `descripcion` VARCHAR(500) NOT NULL,
    `contenido_url` VARCHAR(255) DEFAULT NULL,
    `orden` INT NOT NULL,
    `publicada` BIT(1) NOT NULL DEFAULT b'1',
    `vista` VARCHAR(100) DEFAULT NULL,
    `config_json` LONGTEXT DEFAULT NULL,
    PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- 3. Tabla de Progreso de Estudiantes
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `progreso_estudiante` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `estudiante_id` BIGINT NOT NULL,
    `leccion_id` BIGINT NOT NULL,
    `completado` BIT(1) NOT NULL DEFAULT b'0',
    `puntaje` INT DEFAULT NULL,
    `pregunta_actual` INT DEFAULT NULL,
    `fecha_completado` DATETIME(6) DEFAULT NULL,
    PRIMARY KEY (`id`),
    UNIQUE KEY `uk_estudiante_leccion` (`estudiante_id`, `leccion_id`),
    CONSTRAINT `fk_progreso_estudiante` FOREIGN KEY (`estudiante_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_progreso_leccion` FOREIGN KEY (`leccion_id`) REFERENCES `lecciones` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- ----------------------------------------------------------------------------
-- 4. Semilla Oficial de las 6 Lecciones Multi-Formato Interactivas LSC
-- ----------------------------------------------------------------------------
INSERT IGNORE INTO `lecciones` (`id`, `titulo`, `descripcion`, `contenido_url`, `orden`, `publicada`, `vista`) VALUES
(1, 'Saludos y Cortesía', 'Saluda, preséntate y despídete en LSC con tarjetas 3D, deletreo, memoria y cámara.', '', 1, b'1', 'leccion-saludos'),
(2, 'Números del 1 al 10', 'Domina el conteo en LSC con retos de cálculo en señas, memoria numérica y secuencias.', '', 2, b'1', 'leccion-numeros'),
(3, 'Colores en LSC', 'Identifica y combina los colores en LSC con laboratorio cromático, parejas y deletreo.', '', 3, b'1', 'leccion-colores'),
(4, 'Mi Familia', 'Aprende las señas de los integrantes de la familia con árbol interactivo, parejas y retos.', '', 4, b'1', 'leccion-familia'),
(6, 'Emociones y Expresiones', 'Expresa sentimientos en LSC combinando configuración manual y expresión facial.', '', 5, b'1', 'leccion-emociones'),
(7, 'Frases y Vida Cotidiana', 'Construye diálogos reales, días de la semana y preguntas frecuentes en LSC.', '', 6, b'1', 'leccion-cotidiana');
