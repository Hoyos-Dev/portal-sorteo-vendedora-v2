-- Premio con ese nombre (el nombre es único)
SELECT premio_id
FROM premios
WHERE nombre_premio = %s
