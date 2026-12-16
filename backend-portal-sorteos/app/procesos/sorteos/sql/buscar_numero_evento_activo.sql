-- Otro sorteo ACTIVO que ya use el número del evento (la columna solo tiene valor en los activos)
SELECT sorteo_id, nombre_sorteo
FROM sorteos
WHERE numero_evento_activo = %s
  AND sorteo_id <> %s
