-- Personas al azar entre todos los participantes: una oportunidad por persona
-- Se elige primero solo con los ids, así se ordena menos información
SELECT p.participante_id, p.cedula, p.nombre_completo
FROM (
    SELECT c.participante_id
    FROM participantes c
    WHERE NOT EXISTS (SELECT 1 FROM ganadores g WHERE g.participante_id = c.participante_id)
      AND NOT EXISTS (
          SELECT 1 FROM excluidos_sorteo e
          WHERE e.sorteo_id = %s AND e.participante_id = c.participante_id AND e.esta_excluido = TRUE
      )
    ORDER BY RAND()
    LIMIT %s
) elegidos
JOIN participantes p ON p.participante_id = elegidos.participante_id
ORDER BY RAND()
