-- Cambiar la contraseña de un usuario
UPDATE usuarios
SET hash_contrasena = %s
WHERE usuario_id = %s
