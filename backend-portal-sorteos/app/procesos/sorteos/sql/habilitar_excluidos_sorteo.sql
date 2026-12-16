-- Todos los excluidos del sorteo vuelven a participar
UPDATE excluidos_sorteo
SET esta_excluido = FALSE
WHERE sorteo_id = %s
