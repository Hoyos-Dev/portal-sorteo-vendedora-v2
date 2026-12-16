-- Ganadores con su sorteo, premio y quién los gestionó (queries.py agrega el filtro)
SELECT
    g.ganador_id,
    g.sorteo_id,
    s.nombre_sorteo,
    pr.nombre_premio AS premio_a_sortear,
    pr.tipo_premio,
    g.participante_id,
    p.cedula,
    p.nombre_completo,
    g.estado_proceso,
    g.valor_premio,
    g.fecha_ganador,
    g.fecha_aprobacion,
    ua.nombre_usuario AS usuario_aprobador,
    g.fecha_pago,
    up.nombre_usuario AS usuario_pagador,
    g.metodo_pago,
    g.numero_comprobante
FROM ganadores g
JOIN participantes p ON p.participante_id = g.participante_id
JOIN sorteos s ON s.sorteo_id = g.sorteo_id
JOIN premios pr ON pr.premio_id = s.premio_id
LEFT JOIN usuarios ua ON ua.usuario_id = g.usuario_aprobador_id
LEFT JOIN usuarios up ON up.usuario_id = g.usuario_pagador_id
