-- Personas al azar de una base. Cada fila de la base es una oportunidad:
-- cada fila recibe un número al azar y la persona compite con su mejor número,
-- así quien tiene 4 filas tiene 4 veces más opción y nadie sale repetido
SELECT p.participante_id, p.cedula, p.nombre_completo
FROM (
    SELECT pb.participante_id
    FROM participantes_base pb
    WHERE pb.base_id = %s
      AND NOT EXISTS (SELECT 1 FROM ganadores g WHERE g.participante_id = pb.participante_id)
      AND NOT EXISTS (
          SELECT 1 FROM excluidos_sorteo e
          WHERE e.sorteo_id = %s AND e.participante_id = pb.participante_id AND e.esta_excluido = TRUE
      )
    GROUP BY pb.participante_id
    ORDER BY MIN(RAND())
    LIMIT %s
) elegidos
JOIN participantes p ON p.participante_id = elegidos.participante_id
ORDER BY RAND()
