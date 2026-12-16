-- Registrar un ganador del sorteo
INSERT INTO ganadores (sorteo_id, participante_id, estado_proceso)
VALUES (%s, %s, %s)
