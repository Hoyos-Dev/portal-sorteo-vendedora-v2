import { TipoPremio } from './premio.model';

export type EstadoGanador = 'en_proceso' | 'aprobado' | 'pagado';

export interface GanadorResponse {
  ganador_id: number;
  sorteo_id: number;
  nombre_sorteo: string;
  premio_a_sortear: string;
  tipo_premio: TipoPremio;
  cedula: string;
  nombre_completo: string;
  estado_proceso: EstadoGanador;
  valor_premio: number | null;
  fecha_ganador: string;
  fecha_aprobacion: string | null;
  usuario_aprobador: string | null;
  fecha_pago: string | null;
  usuario_pagador: string | null;
  metodo_pago: string | null;
  numero_comprobante: string | null;
}

export interface AprobarGanadorRequest {
  /** null en los premios físicos. */
  valor_premio: number | null;
}

export interface PagarGanadorRequest {
  metodo_pago: string;
  numero_comprobante: string;
}

export interface OperacionGanadorResponse {
  mensaje: string;
  ganador_id: number;
  estado_actual: EstadoGanador;
}
