from typing import Any, Dict, List, Optional, Tuple

from app.core.config import settings
from app.db.consultas import consultar, consultar_uno, ejecutar, insertar, insertar_lote
from app.db.sql import cargar_sql


# ---------- Bases ----------

async def crear_base(conn, datos: dict, usuario_id: int) -> int:
    return await insertar(
        conn, cargar_sql(__file__, "crear_base"), (datos['nombre_base'], datos['descripcion'], usuario_id)
    )


async def listar_bases(conn) -> List[Dict[str, Any]]:
    """De la más reciente a la más antigua."""
    return await consultar(conn, cargar_sql(__file__, "seleccionar_bases") + " ORDER BY bp.fecha_creacion DESC")


async def obtener_base_por_id(conn, base_id: int) -> Optional[Dict[str, Any]]:
    return await consultar_uno(conn, cargar_sql(__file__, "seleccionar_bases") + " WHERE bp.base_id = %s", (base_id,))


async def existe_nombre(conn, nombre_base: str) -> bool:
    return await consultar_uno(conn, cargar_sql(__file__, "buscar_nombre"), (nombre_base,)) is not None


async def contar_sorteos_base(conn, base_id: int) -> int:
    fila = await consultar_uno(conn, cargar_sql(__file__, "contar_sorteos_base"), (base_id,))
    return fila['total']


async def eliminar_participantes_unicos_base(conn, base_id: int) -> int:
    """Personas que no quedan en otra base y nunca han ganado (incluye las que ya estaban sueltas)."""
    return await ejecutar(conn, cargar_sql(__file__, "eliminar_participantes_unicos_base"), (base_id,))


async def eliminar_base(conn, base_id: int) -> None:
    """Sus filas de participantes_base se borran en cascada."""
    await ejecutar(conn, cargar_sql(__file__, "eliminar_base"), (base_id,))


async def listar_participantes_base(conn, base_id: int) -> List[Dict[str, Any]]:
    return await consultar(conn, cargar_sql(__file__, "listar_participantes_base"), (base_id,))


async def actualizar_total_participantes(conn, base_id: int) -> None:
    await ejecutar(conn, cargar_sql(__file__, "actualizar_total_participantes"), (base_id, base_id))


# ---------- Carga por lotes ----------

async def _ids_por_cedula(conn, cedulas: List[str]) -> Dict[str, int]:
    """{cedula en minúsculas: participante_id} de las que ya existen."""
    ids: Dict[str, int] = {}
    for i in range(0, len(cedulas), settings.TAMANO_LOTE):
        lote = cedulas[i:i + settings.TAMANO_LOTE]
        marcas = ', '.join(['%s'] * len(lote))
        for fila in await consultar(
            conn, f"SELECT participante_id, cedula FROM participantes WHERE cedula IN ({marcas})", lote
        ):
            ids[fila['cedula'].lower()] = fila['participante_id']
    return ids


async def cargar_participantes(conn, base_id: int, filas: List[Tuple[str, str]]) -> int:
    """
    Crea las personas que falten y agrega una fila a la base por cada fila del archivo.
    Devuelve cuántas personas nuevas se crearon.
    """
    # Primera aparición de cada cédula (la BD no distingue mayúsculas)
    personas: Dict[str, Tuple[str, str]] = {}
    for cedula, nombre in filas:
        personas.setdefault(cedula.lower(), (cedula, nombre))

    cedulas = [cedula for cedula, _ in personas.values()]
    ids = await _ids_por_cedula(conn, cedulas)
    nuevas = [persona for clave, persona in personas.items() if clave not in ids]
    if nuevas:
        await insertar_lote(conn, "INSERT INTO participantes (cedula, nombre_completo) VALUES (%s, %s)", nuevas)
        ids.update(await _ids_por_cedula(conn, [cedula for cedula, _ in nuevas]))

    await insertar_lote(
        conn,
        "INSERT INTO participantes_base (base_id, participante_id) VALUES (%s, %s)",
        [(base_id, ids[cedula.lower()]) for cedula, _ in filas]
    )
    return len(nuevas)
