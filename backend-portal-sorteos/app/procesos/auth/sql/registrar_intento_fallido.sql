-- Sumar un intento fallido
UPDATE usuarios
SET intentos_fallidos = intentos_fallidos + 1
WHERE usuario_id = %s
