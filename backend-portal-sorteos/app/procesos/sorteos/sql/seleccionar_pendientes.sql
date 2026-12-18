-- Ganadores que faltan por recibir su premio (queries.py agrega el filtro por sorteo y el orden):
-- sin aprobar, o aprobados y sin pagar (monetarios y físicos). Los bonos nacen pagados
SELECT
    g.ganador_id,
    g.sorteo_id,
    s.nombre_sorteo,
    s.numero_evento,
    pr.nombre_premio AS premio_a_sortear,
    pr.tipo_premio,
    p.cedula,
    p.nombre_completo,
    g.estado_proceso,
    g.fecha_ganador
FROM ganadores g
JOIN participantes p ON p.participante_id = g.participante_id
JOIN sorteos s ON s.sorteo_id = g.sorteo_id
JOIN premios pr ON pr.premio_id = s.premio_id
WHERE g.estado_proceso IN ('en_proceso', 'aprobado')
