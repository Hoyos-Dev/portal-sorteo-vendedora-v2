"""Lectura del Excel o CSV de participantes."""
import io

import polars as pl

from app.core.errores import ReglaNegocio
from app.core.logging import logger

EXTENSIONES = ('.xlsx', '.xls', '.csv')
# Nombres aceptados para cada columna, en orden de prioridad
COLUMNAS_CEDULA = ['documento', 'cedula', 'cc', 'identificacion', 'id', 'num_documento']
COLUMNAS_NOMBRE = ['nombre', 'nombre_completo', 'nombres', 'name', 'participante']
# Tamaños de la tabla participantes
MAX_CEDULA = 20
MAX_NOMBRE = 200


def validar_extension(nombre: str) -> None:
    if not nombre.endswith(EXTENSIONES):
        raise ReglaNegocio("El archivo debe ser Excel (.xlsx, .xls) o CSV (.csv)")


def _abrir(nombre: str, contenido: bytes) -> pl.DataFrame:
    try:
        if nombre.endswith('.csv'):
            separador = ';' if b';' in contenido.split(b'\n', 1)[0] else ','
            # Todo como texto, para no perder los ceros a la izquierda
            return pl.read_csv(io.BytesIO(contenido), separator=separador, infer_schema=False, encoding='utf8-lossy')
        # Igual que el CSV: todo como texto, la cédula queda tal como se ve en Excel
        return pl.read_excel(io.BytesIO(contenido), infer_schema_length=0)
    except Exception as error:
        logger.warning(f"No se pudo leer el archivo {nombre}: {error}")
        raise ReglaNegocio("No se pudo leer el archivo. Revise que no esté dañado.")


def leer_participantes(nombre: str, contenido: bytes) -> list[tuple[str, str]]:
    """Devuelve [(cedula, nombre)]. No quita repetidos: cada fila es una oportunidad de ganar."""
    df = _abrir(nombre, contenido)
    df = df.rename({columna: columna.lower().strip().replace(' ', '_') for columna in df.columns})
    cedula = next((c for c in COLUMNAS_CEDULA if c in df.columns), None)
    nombre_completo = next((c for c in COLUMNAS_NOMBRE if c in df.columns), None)
    if not cedula or not nombre_completo:
        raise ReglaNegocio(
            f"El archivo debe tener las columnas 'documento' y 'nombre'. Tiene: {', '.join(df.columns)}"
        )

    validas = df.select(
        # Fila como se ve en Excel: la 1 es la de los títulos
        (pl.int_range(pl.len()) + 2).alias('fila'),
        pl.col(cedula).cast(pl.Utf8).str.strip_chars().alias('cedula'),
        pl.col(nombre_completo).cast(pl.Utf8).str.strip_chars().alias('nombre_completo')
    ).filter((pl.col('cedula') != '') & (pl.col('nombre_completo') != ''))

    if validas.is_empty():
        raise ReglaNegocio("No se encontraron participantes válidos en el archivo")

    largas = validas.filter(
        (pl.col('cedula').str.len_chars() > MAX_CEDULA) | (pl.col('nombre_completo').str.len_chars() > MAX_NOMBRE)
    )
    if not largas.is_empty():
        numeros = largas['fila'].to_list()
        lista = ', '.join(str(n) for n in numeros[:10]) + (f" y {len(numeros) - 10} más" if len(numeros) > 10 else '')
        raise ReglaNegocio(
            f"No se cargó nada: {len(numeros)} fila(s) tienen la cédula o el nombre demasiado largos (fila {lista}). "
            f"Máximo {MAX_CEDULA} caracteres en la cédula y {MAX_NOMBRE} en el nombre. Corríjalas y cargue de nuevo."
        )
    return validas.select('cedula', 'nombre_completo').rows()
