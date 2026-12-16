-- Obtener ganadores de un sorteo
SELECT
    g.ganador_id,
    g.participante_id,
    p.cedula,
    p.nombre_completo,
    g.estado_proceso,
    g.valor_premio,
    g.fecha_ganador,
    g.fecha_aprobacion,
    g.fecha_pago
FROM ganadores g
JOIN participantes p ON g.participante_id = p.participante_id
WHERE g.sorteo_id = %s
ORDER BY g.fecha_ganador DESC
