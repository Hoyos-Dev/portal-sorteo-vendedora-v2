-- Personas que se quitaron como ganadoras, con su sorteo (queries.py agrega el filtro o el orden)
SELECT
    e.excluido_id,
    e.sorteo_id,
    s.nombre_sorteo,
    p.cedula,
    p.nombre_completo,
    e.esta_excluido,
    -- Si la excluyeron más de una vez, cuenta la última
    IF(e.esta_excluido, e.fecha_actualizacion, e.fecha_exclusion) AS fecha_exclusion
FROM excluidos_sorteo e
JOIN participantes p ON p.participante_id = e.participante_id
JOIN sorteos s ON s.sorteo_id = e.sorteo_id
