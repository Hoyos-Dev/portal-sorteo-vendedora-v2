-- Premios con su uso (queries.py agrega el filtro)
-- reservados: unidades que los sorteos descontaron del almacén al crearse
SELECT
    p.premio_id,
    p.nombre_premio,
    p.descripcion,
    p.tipo_premio,
    p.cantidad_disponible,
    p.esta_activo,
    p.fecha_creacion,
    COALESCE(u.reservados, 0) AS reservados,
    COALESCE(u.entregados, 0) AS entregados,
    COALESCE(u.total_sorteos, 0) AS total_sorteos
FROM premios p
LEFT JOIN (
    SELECT
        s.premio_id,
        COUNT(*) AS total_sorteos,
        SUM(COALESCE(s.maximo_ganadores, 0)) AS reservados,
        SUM((SELECT COUNT(*) FROM ganadores g WHERE g.sorteo_id = s.sorteo_id)) AS entregados
    FROM sorteos s
    GROUP BY s.premio_id
) u ON u.premio_id = p.premio_id
