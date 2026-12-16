-- Crear un nuevo premio
INSERT INTO premios (
    nombre_premio,
    descripcion,
    tipo_premio,
    cantidad_disponible
) VALUES (%s, %s, %s, %s)
