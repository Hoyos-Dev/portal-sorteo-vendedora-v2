-- Registrar cambio de estado en historial
INSERT INTO historial_estados (
    ganador_id,
    estado_anterior,
    estado_nuevo,
    usuario_id,
    observaciones
) VALUES (%s, %s, %s, %s, %s)
