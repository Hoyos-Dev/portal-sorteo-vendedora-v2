-- Excluye a una persona del sorteo (o la vuelve a excluir si la habían habilitado)
INSERT INTO excluidos_sorteo (sorteo_id, participante_id, esta_excluido)
VALUES (%s, %s, TRUE)
ON DUPLICATE KEY UPDATE esta_excluido = TRUE
