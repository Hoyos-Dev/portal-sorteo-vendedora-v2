"""Pool de conexiones a MySQL (XAMPP) usando aiomysql."""
from contextlib import asynccontextmanager
from typing import Any, Dict, Optional

import aiomysql

from app.core.config import settings
from app.core.errores import ErrorPortal, ReglaNegocio, ServicioNoDisponible
from app.core.logging import logger

CODIGO_DUPLICADO = 1062
# Usuario o base incorrectos, demasiadas conexiones, MySQL apagado o conexión caída
CODIGOS_SIN_CONEXION = {1040, 1045, 1049, 2002, 2003, 2006, 2013, 2055}


class MySQLConnectionPool:
    """Pool de conexiones a MySQL."""

    _pool: Optional[aiomysql.Pool] = None

    @classmethod
    async def initialize_pool(cls) -> None:
        cls._pool = await aiomysql.create_pool(
            host=settings.DATABASE_HOST,
            port=settings.DATABASE_PORT,
            user=settings.DATABASE_USER,
            password=settings.DATABASE_PASSWORD,
            db=settings.DATABASE_NAME,
            minsize=settings.POOL_SIZE,
            maxsize=settings.POOL_SIZE + settings.MAX_OVERFLOW,
            autocommit=True,  # Lo que deba ser "todo o nada" usa transaccion() de db/consultas.py
            charset="utf8mb4",
            connect_timeout=settings.POOL_TIMEOUT,
            pool_recycle=settings.POOL_RECYCLE
        )
        logger.info(f"Base de datos: {settings.DATABASE_HOST}:{settings.DATABASE_PORT}/{settings.DATABASE_NAME}")

    @classmethod
    @asynccontextmanager
    async def get_connection(cls):
        """
        Presta una conexión del pool. Todos los errores inesperados se registran y se convierten aquí,
        por eso los servicios no repiten try/except. El pool descarta solo las conexiones caídas:
        si MySQL se reinicia, la siguiente petición ya funciona.
        """
        if not cls._pool:
            raise ServicioNoDisponible("Base de datos no inicializada")

        try:
            async with cls._pool.acquire() as conn:
                yield conn
        except ErrorPortal:
            raise
        except aiomysql.IntegrityError as error:
            if error.args and error.args[0] == CODIGO_DUPLICADO:
                raise ReglaNegocio("Ya existe un registro con esos datos")
            logger.exception("Error de integridad en la base de datos")
            raise ReglaNegocio("No se puede: hay otros datos que dependen de este registro")
        except Exception as error:
            if isinstance(error, aiomysql.OperationalError) and error.args and error.args[0] in CODIGOS_SIN_CONEXION:
                logger.exception("Sin conexión con la base de datos")
                raise ServicioNoDisponible(
                    "No hay conexión con la base de datos. Revise que MySQL esté iniciado en XAMPP."
                )
            logger.exception("Error inesperado")
            raise ErrorPortal("No fue posible completar la operación. Inténtelo nuevamente.")

    @classmethod
    def get_status(cls) -> Dict[str, Any]:
        return {
            "available": cls._pool is not None,
            "pool_size": cls._pool.size if cls._pool else 0,
            "pool_free": cls._pool.freesize if cls._pool else 0
        }

    @classmethod
    async def close_pool(cls) -> None:
        if cls._pool:
            cls._pool.close()
            await cls._pool.wait_closed()
