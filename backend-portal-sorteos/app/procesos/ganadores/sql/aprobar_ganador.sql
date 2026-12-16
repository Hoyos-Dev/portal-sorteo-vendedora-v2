-- Aprobar ganador y asignar valor premio
UPDATE ganadores
SET estado_proceso = 'aprobado',
    valor_premio = %s,
    fecha_aprobacion = NOW(),
    usuario_aprobador_id = %s
WHERE ganador_id = %s
