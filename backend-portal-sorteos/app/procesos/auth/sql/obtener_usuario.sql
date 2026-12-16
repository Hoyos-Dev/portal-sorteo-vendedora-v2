-- Usuario por su nombre (es único)
SELECT usuario_id, nombre_usuario, hash_contrasena, rol, esta_activo, intentos_fallidos
FROM usuarios
WHERE nombre_usuario = %s
