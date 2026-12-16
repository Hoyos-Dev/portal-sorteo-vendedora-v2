"""Valores del negocio. Deben coincidir con los ENUM de BD/01_esquema.sql."""
from typing import Literal

TipoRol = Literal['admin', 'auditoria', 'tesoreria', 'sorteos']
TipoPremio = Literal['monetario', 'fisico', 'bono']
TipoCriterio = Literal['por_nombre', 'manual_espontaneo']
TipoEstadoSorteo = Literal['activo', 'finalizado', 'cancelado']
TipoEstadoGanador = Literal['en_proceso', 'aprobado', 'pagado']


class Rol:
    ADMIN = 'admin'
    SORTEOS = 'sorteos'  # Solo juega los sorteos
    CON_CONTRASENA = (ADMIN, SORTEOS)  # Los demás entran solo eligiendo el rol


class Premio:
    MONETARIO = 'monetario'
    FISICO = 'fisico'
    BONO = 'bono'


class Criterio:
    MANUAL_ESPONTANEO = 'manual_espontaneo'


class EstadoSorteo:
    ACTIVO = 'activo'
    FINALIZADO = 'finalizado'


class EstadoGanador:
    EN_PROCESO = 'en_proceso'
    APROBADO = 'aprobado'
    PAGADO = 'pagado'


MAX_NUMERO_EVENTO = 9999
