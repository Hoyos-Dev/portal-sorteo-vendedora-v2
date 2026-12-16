-- Sorteos que usan una base
SELECT COUNT(*) AS total
FROM sorteos
WHERE base_participantes_id = %s
