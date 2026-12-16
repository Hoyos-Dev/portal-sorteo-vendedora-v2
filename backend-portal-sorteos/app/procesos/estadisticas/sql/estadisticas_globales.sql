-- Totales generales, leídos en una sola consulta
SELECT
    p.total_participantes,
    s.total_sorteos,
    s.sorteos_activos,
    s.sorteos_finalizados,
    g.total_ganadores,
    g.ganadores_en_proceso,
    g.ganadores_aprobados,
    g.ganadores_pagados,
    pr.total_premios_disponibles,
    g.valor_total_pagado
-- Personas distintas que están en alguna base (no filas ni personas sueltas)
FROM (SELECT COUNT(DISTINCT participante_id) AS total_participantes FROM participantes_base) p
CROSS JOIN (
    SELECT
        COUNT(*) AS total_sorteos,
        COALESCE(SUM(estado_sorteo = 'activo'), 0) AS sorteos_activos,
        COALESCE(SUM(estado_sorteo = 'finalizado'), 0) AS sorteos_finalizados
    FROM sorteos
) s
CROSS JOIN (
    SELECT
        COUNT(*) AS total_ganadores,
        COALESCE(SUM(estado_proceso = 'en_proceso'), 0) AS ganadores_en_proceso,
        COALESCE(SUM(estado_proceso = 'aprobado'), 0) AS ganadores_aprobados,
        COALESCE(SUM(estado_proceso = 'pagado'), 0) AS ganadores_pagados,
        COALESCE(SUM(IF(estado_proceso = 'pagado', valor_premio, 0)), 0) AS valor_total_pagado
    FROM ganadores
) g
CROSS JOIN (
    -- NULL significa sin límite: no se suma
    SELECT COALESCE(SUM(cantidad_disponible), 0) AS total_premios_disponibles
    FROM premios
    WHERE esta_activo = TRUE
) pr
