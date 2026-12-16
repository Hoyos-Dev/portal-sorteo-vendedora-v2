from pydantic import BaseModel


class EstadisticasGlobalesResponse(BaseModel):
    total_participantes: int
    total_sorteos: int
    sorteos_activos: int
    sorteos_finalizados: int
    total_ganadores: int
    ganadores_en_proceso: int
    ganadores_aprobados: int
    ganadores_pagados: int
    total_premios_disponibles: int
    valor_total_pagado: float
