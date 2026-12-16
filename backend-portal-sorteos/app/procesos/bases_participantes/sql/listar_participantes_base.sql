-- Listar participantes de una base específica
SELECT
    p.participante_id,
    p.cedula,
    p.nombre_completo,
    pb.fecha_asignacion
FROM participantes_base pb
JOIN participantes p ON pb.participante_id = p.participante_id
WHERE pb.base_id = %s
ORDER BY p.nombre_completo
