# API del Portal de Sorteos Gane

FastAPI y MariaDB (XAMPP). Documentación de los endpoints: `http://localhost:8000/docs`.

## Ejecutar

- Con doble clic: `inicio/Iniciar API Portal Sorteos.bat`. Crea el entorno, el `.env` y la base si faltan.
- Para que entren otros computadores: `inicio/Iniciar API Portal Sorteos - Servidor.bat` (puerto 8001, toda la red). El normal usa el 8000 y solo este computador.
- Para apagarla: `inicio/Detener API Portal Sorteos.bat` (o `- Servidor.bat`). Cierra su ventana y, si la API del otro modo está apagada, apaga MySQL (cierre ordenado) y el panel de XAMPP.
- A mano, con el entorno ya creado: `venv\Scripts\python -m uvicorn app.main:app --port 8000`.
- Si cambia un archivo `.sql` hay que reiniciar la API: se leen una sola vez.

## Estructura

| Carpeta | Responsabilidad |
|---|---|
| `app/core/config.py` | Todos los parámetros. Se cambian desde `.env` (ver `.env.example`) |
| `app/core/constantes.py` | Roles, tipos y estados. Deben coincidir con los ENUM de la base |
| `app/core/errores.py` | Errores del negocio y su conversión a respuesta HTTP |
| `app/core/` | Además: seguridad, logs y generación de Excel |
| `app/db/` | Pool de conexiones, funciones de consulta, transacciones y lectura de `.sql` |
| `app/procesos/<modulo>/` | Un módulo del negocio |
| `BD/` | Esquema y scripts ([README](BD/README.md)) |

Cada módulo tiene las mismas capas, y cada una solo llama a la siguiente:

| Archivo | Responsabilidad |
|---|---|
| `router.py` | Rutas, permisos y documentación |
| `models.py` | Datos de entrada y salida |
| `service.py` | Reglas del negocio y transacciones |
| `queries.py` | Ejecuta las consultas |
| `sql/` | Las consultas. Los `seleccionar_*.sql` son la base común; `queries.py` agrega el filtro |

Sorteos es el más grande y reparte los servicios: `service.py` (administración), `juego.py`, `reportes.py` y `reglas.py` (validaciones comunes). Las bases de participantes leen el Excel en `archivo.py`.

## Reglas

- Los servicios lanzan `ReglaNegocio`, `NoEncontrado`, etc. Nunca `HTTPException`.
- Lo que deba ser "todo o nada" va dentro de `transaccion(conn)`. También evita que dos computadores escriban a la vez.
- No repetir `try/except` de base de datos: el pool registra y convierte los errores.
- Si cambian las reglas del juego, actualizar la guía del front (`shared/guia-juego/guia-juego.const.ts`).
