"""Registro de eventos: consola y un archivo por día en logs/."""
import logging
import sys
from logging.handlers import TimedRotatingFileHandler

from app.core.config import settings

FORMATO = logging.Formatter("%(asctime)s - %(name)s - %(levelname)s - %(message)s")

logger = logging.getLogger("app")


def configurar_logging() -> None:
    """Si el archivo no se puede abrir, la API sigue funcionando solo con la consola."""
    consola = logging.StreamHandler(sys.stdout)
    consola.setFormatter(FORMATO)
    logger.setLevel(logging.INFO)
    logger.propagate = False
    logger.handlers = [consola]

    try:
        settings.CARPETA_LOGS.mkdir(parents=True, exist_ok=True)
        archivo = TimedRotatingFileHandler(
            settings.CARPETA_LOGS / "portal.log", when="midnight", backupCount=settings.DIAS_LOGS, encoding="utf-8"
        )
    except OSError as error:
        logger.warning(f"No se pudo crear el archivo de logs: {error}")
        return

    archivo.setFormatter(FORMATO)
    for nombre in ("app", "uvicorn", "uvicorn.access"):
        logging.getLogger(nombre).addHandler(archivo)
