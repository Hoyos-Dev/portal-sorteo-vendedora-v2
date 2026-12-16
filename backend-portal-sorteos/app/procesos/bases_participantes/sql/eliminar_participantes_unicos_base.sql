-- Eliminar personas que no quedan en ninguna otra base y nunca han ganado.
-- Barre también las que quedaron sueltas antes (p. ej. ganadores borrados después de su base)
DELETE p FROM participantes p
WHERE NOT EXISTS (SELECT 1 FROM participantes_base pb WHERE pb.participante_id = p.participante_id AND pb.base_id <> %s)
  AND NOT EXISTS (SELECT 1 FROM ganadores g WHERE g.participante_id = p.participante_id)
