-- Premios del evento Festival de las Estrellas (diciembre 2026).
-- Se ejecuta a mano, una vez, con la base recién creada (antes de crear sorteos):
--   phpMyAdmin > base sorteos > Importar, o
--   "C:\xampp\mysql\bin\mysql.exe" -u root --default-character-set=utf8mb4 < "BD\03_premios_evento.sql"
-- Si un premio ya existe, deja su tipo y cantidad como aquí y lo activa.
--
-- Tanda           Ganadores  Premio
-- Primera         80         $200.000
--                 40         Bicicleta
-- Segunda         5          Barra de sonido
--                 60         $500.000
--                 5          Televisor
-- Tercera         40         $500.000   (100 en total con la segunda)
-- Premios mayores 6          Moto
-- Total           236
USE sorteos;

INSERT INTO premios (nombre_premio, descripcion, tipo_premio, cantidad_disponible) VALUES
    ('200000',          'Primera tanda',            'monetario', 80),
    ('500000',          'Segunda y tercera tanda',  'monetario', 100),
    ('Bicicleta',       'Primera tanda',            'fisico',    40),
    ('Barra de sonido', 'Segunda tanda',            'fisico',    5),
    ('Televisor',       'Segunda tanda',            'fisico',    5),
    ('Moto',            'Premios mayores',          'fisico',    6)
ON DUPLICATE KEY UPDATE
    descripcion         = VALUES(descripcion),
    tipo_premio         = VALUES(tipo_premio),
    cantidad_disponible = VALUES(cantidad_disponible),
    esta_activo         = TRUE;
