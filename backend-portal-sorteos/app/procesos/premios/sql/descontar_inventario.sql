-- Descontar unidades de un premio solo si alcanzan (una cantidad negativa las devuelve)
UPDATE premios
SET cantidad_disponible = cantidad_disponible - %s
WHERE premio_id = %s
  AND cantidad_disponible >= %s
