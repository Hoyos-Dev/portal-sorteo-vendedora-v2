-- Elimina todos los ganadores de un sorteo
DELETE FROM ganadores
WHERE sorteo_id = %s
