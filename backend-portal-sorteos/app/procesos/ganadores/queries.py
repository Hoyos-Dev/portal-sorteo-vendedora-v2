from decimal import Decimal
from typing import Any, Dict, List, Optional

from app.core.constantes import Premio
from app.db.consultas import consultar, consultar_uno, ejecutar
from app.db.sql import cargar_sql


async def listar_ganadores(conn, incluir_bonos: bool) -> List[Dict[str, Any]]:
    """Del más reciente al más antiguo."""
    query = cargar_sql(__file__, "seleccionar_ganadores")
    parametros = ()
    if not incluir_bonos:
        query += " WHERE pr.tipo_premio <> %s"
        parametros = (Premio.BONO,)
    return await consultar(conn, f"{query} ORDER BY g.fecha_ganador DESC, g.ganador_id DESC", parametros)


async def obtener_ganador_por_id(conn, ganador_id: int) -> Optional[Dict[str, Any]]:
    query = cargar_sql(__file__, "seleccionar_ganadores") + " WHERE g.ganador_id = %s"
    return await consultar_uno(conn, query, (ganador_id,))


async def aprobar_ganador(conn, ganador_id: int, valor_premio: Optional[Decimal], usuario_id: int) -> None:
    await ejecutar(conn, cargar_sql(__file__, "aprobar_ganador"), (valor_premio, usuario_id, ganador_id))


async def pagar_ganador(conn, ganador_id: int, usuario_id: int, metodo_pago: str, numero_comprobante: str) -> None:
    await ejecutar(
        conn, cargar_sql(__file__, "pagar_ganador"), (usuario_id, metodo_pago, numero_comprobante, ganador_id)
    )


async def registrar_historial(
    conn, ganador_id: int, estado_anterior: str, estado_nuevo: str, usuario_id: int, observaciones: Optional[str]
) -> None:
    await ejecutar(
        conn,
        cargar_sql(__file__, "registrar_historial"),
        (ganador_id, estado_anterior, estado_nuevo, usuario_id, observaciones)
    )
