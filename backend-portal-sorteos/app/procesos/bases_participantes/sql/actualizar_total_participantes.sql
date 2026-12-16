-- Actualizar el contador de participantes de una base
UPDATE bases_participantes
SET total_participantes = (
    SELECT COUNT(*)
    FROM participantes_base
    WHERE base_id = %s
)
WHERE base_id = %s
