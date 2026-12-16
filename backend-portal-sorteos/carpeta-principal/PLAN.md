# Plan del refactor (dic 2026)

Respaldos: front `9ab9a1a`, back `c6978f4` (Azure) y `respaldos-bd/` (volcado de la BD).
No se toca `front .../game/components/view-game`.

- [x] 1. Back: conexión, transacciones, consultas centralizadas, Excel por lotes, sin código muerto. Importa y la sintaxis de los SQL pasa EXPLAIN. SIN PROBAR: los endpoints (el usuario prueba).
- [x] 2. BD: quitar índices repetidos y tipos de sorteo sin uso; DDL al día. Se demuestra: SHOW INDEX.
- [x] 3. Front: base PrimeNG + Tailwind, carga por pantalla, producción = localhost. Compila sin avisos.
- [x] 4. Front: todas las pantallas migradas. Compila y Material solo queda para view-game. SIN PROBAR en el navegador (el usuario prueba).
- [x] 5. Imágenes livianas, README y limpieza.
- [ ] 6. El usuario prueba; después, si lo pide, commit y push de front y back.

# Segunda etapa: esquema `sorteos` y arquitectura limpia

- [x] 1. BD: esquema nuevo `sorteos` (premio por id, reglas en la BD, sin columnas muertas) y copia de datos desde `portal_sorteos`, que no se borra. Se demuestra: mismo número de filas por tabla.
- [x] 2. Back: errores del negocio separados de HTTP, constantes y parámetros en un solo lugar, sin SQL repetido. Se demuestra: importa y cada SQL pasa EXPLAIN.
- [x] 3. Front: navegación fija, tablas a todo el ancho, formularios en panel lateral, aprobar y pagar desde la tabla. Se demuestra: `ng build` sin avisos y view-game idéntico.
- [x] 4. Limpieza de archivos sin uso, README y accesos directos.
- [ ] 5. El usuario prueba; commit y push solo si lo pide.

Estado: 1 a 4 hechos. SIN PROBAR: pantallas en el navegador, escrituras del API, accesos directos .bat, instalación desde cero.
Volver atrás: `DATABASE_NAME=portal_sorteos` no alcanza; hay que volver también al código de los commits de respaldo.

# Tercera etapa: estilo propio, dashboard y velocidad

- [x] 1. Menú lateral, colores por módulo y fondo claro en todo el portal. Se demuestra: `ng build` sin avisos.
- [x] 2. Dashboard de auditoría (admin y auditoría) con datos de `/ganadores`. Se quitaron `/estadisticas/participantes` y `/estadisticas/desglosadas-por-tipo`, que ya nadie usaba.
- [x] 3. Jugar más rápido: API por 127.0.0.1 (conexión de 215 ms a 1 ms), pantallas y fondo del juego precargados, acceso directo con versión optimizada. view-game idéntico (diff).
- [ ] 4. El usuario prueba. SIN PROBAR en el navegador.
