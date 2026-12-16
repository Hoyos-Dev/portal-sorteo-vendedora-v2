-- Guardar el inicio de sesión y reiniciar los intentos fallidos
UPDATE usuarios
SET ultimo_inicio_sesion = NOW(),
    intentos_fallidos = 0
WHERE usuario_id = %s
