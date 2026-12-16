-- Crear un nuevo sorteo (nace activo)
INSERT INTO sorteos (
    nombre_sorteo,
    premio_id,
    mostrar_ganadores,
    maximo_ganadores,
    criterio_sorteo,
    tipo_criterio,
    usuario_creador_id,
    base_participantes_id,
    numero_evento
) VALUES (
    %(nombre_sorteo)s,
    %(premio_id)s,
    %(mostrar_ganadores)s,
    %(maximo_ganadores)s,
    %(criterio_sorteo)s,
    %(tipo_criterio)s,
    %(usuario_id)s,
    %(base_participantes_id)s,
    %(numero_evento)s
)
