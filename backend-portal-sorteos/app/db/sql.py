"""Lectura de los archivos .sql de cada módulo."""
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=None)
def cargar_sql(ruta_modulo: str, nombre_archivo: str) -> str:
    """
    Lee sql/<nombre_archivo>.sql de la carpeta del módulo (ruta_modulo = __file__).
    Se lee del disco una sola vez: si cambia un .sql hay que reiniciar la API.
    """
    return (Path(ruta_modulo).parent / "sql" / f"{nombre_archivo}.sql").read_text(encoding="utf-8")
