-- Bases de participantes con su creador (queries.py agrega el filtro)
SELECT
    bp.base_id,
    bp.nombre_base,
    bp.descripcion,
    bp.total_participantes,
    bp.fecha_creacion,
    u.nombre_usuario AS usuario_creador
FROM bases_participantes bp
LEFT JOIN usuarios u ON u.usuario_id = bp.usuario_creador_id
