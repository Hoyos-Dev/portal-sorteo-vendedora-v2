-- Sorteos con sus ganadores para los reportes en Excel (queries.py agrega el filtro)
SELECT
    s.sorteo_id,
    s.nombre_sorteo,
    pr.nombre_premio AS premio_a_sortear,
    s.mostrar_ganadores,
    s.maximo_ganadores,
    s.estado_sorteo,
    s.fecha_creacion,
    s.fecha_ejecucion,
    u.nombre_usuario AS creador,
    g.ganador_id,
    p.cedula,
    p.nombre_completo,
    g.estado_proceso,
    g.fecha_ganador,
    g.valor_premio,
    g.fecha_aprobacion,
    g.fecha_pago,
    g.metodo_pago
FROM sorteos s
JOIN premios pr ON pr.premio_id = s.premio_id
LEFT JOIN usuarios u ON u.usuario_id = s.usuario_creador_id
LEFT JOIN ganadores g ON g.sorteo_id = s.sorteo_id
LEFT JOIN participantes p ON p.participante_id = g.participante_id
