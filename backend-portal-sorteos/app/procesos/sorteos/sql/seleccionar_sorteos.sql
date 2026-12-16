-- Sorteos con su premio, creador, base y total de ganadores (queries.py agrega el filtro)
SELECT
    s.sorteo_id,
    s.nombre_sorteo,
    s.premio_id,
    pr.nombre_premio AS premio_a_sortear,
    s.mostrar_ganadores,
    s.maximo_ganadores,
    s.criterio_sorteo,
    s.tipo_criterio,
    s.estado_sorteo,
    s.fecha_creacion,
    s.fecha_ejecucion,
    u.nombre_usuario AS usuario_creador,
    (SELECT COUNT(*) FROM ganadores g WHERE g.sorteo_id = s.sorteo_id) AS total_ganadores_actuales,
    s.base_participantes_id,
    bp.nombre_base AS nombre_base_participantes,
    s.numero_evento
FROM sorteos s
JOIN premios pr ON pr.premio_id = s.premio_id
LEFT JOIN usuarios u ON u.usuario_id = s.usuario_creador_id
LEFT JOIN bases_participantes bp ON bp.base_id = s.base_participantes_id
