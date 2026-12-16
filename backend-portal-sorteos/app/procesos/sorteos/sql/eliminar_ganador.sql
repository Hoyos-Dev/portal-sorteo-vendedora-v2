-- Elimina un solo ganador, únicamente si no ha sido aprobado ni pagado por una persona
-- (los bonos nacen en estado 'pagado' pero sin fecha_pago, por eso se miran las fechas)
DELETE FROM ganadores
WHERE ganador_id = %s
  AND sorteo_id = %s
  AND fecha_aprobacion IS NULL
  AND fecha_pago IS NULL
