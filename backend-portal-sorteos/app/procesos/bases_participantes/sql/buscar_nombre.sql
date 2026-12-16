-- Buscar una base por su nombre (es único)
SELECT base_id
FROM bases_participantes
WHERE nombre_base = %s
