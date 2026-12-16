-- Ganadores que una persona ya aprobó o pagó
-- (los bonos nacen en estado 'pagado' pero sin fechas, por eso no cuentan)
SELECT COUNT(*) AS total
FROM ganadores
WHERE sorteo_id = %s
  AND (fecha_aprobacion IS NOT NULL OR fecha_pago IS NOT NULL)
