import { TipoPremio } from './premio.model';

export type TipoCriterio = 'por_nombre' | 'manual_espontaneo';

export interface SorteoCreate {
  nombre_sorteo: string;
  premio_id: number;
  mostrar_ganadores: number;
  maximo_ganadores: number;
  tipo_criterio: TipoCriterio;
  criterio_sorteo: string | null;
  base_participantes_id: number | null; // null = todos los participantes
  numero_evento: number | null; // número para cambiar a este sorteo desde el juego
}

/** Solo se envían los campos que cambian. */
export interface SorteoUpdate {
  mostrar_ganadores?: number;
  maximo_ganadores?: number;
  tipo_criterio?: TipoCriterio;
  estado_sorteo?: string;
  numero_evento?: number | null; // null = quitar el número
}

export interface SorteoResponse {
  sorteo_id: number;
  nombre_sorteo: string;
  premio_id: number;
  premio_a_sortear: string;
  mostrar_ganadores: number;
  maximo_ganadores: number | null;
  tipo_criterio: string | null;
  criterio_sorteo: string | null;
  estado_sorteo: string;
  fecha_creacion: string;
  total_ganadores_actuales: number;
  nombre_base_participantes: string | null;
  numero_evento: number | null;
}

export interface ListaSorteosResponse {
  sorteos: SorteoResponse[];
  total: number;
}

export interface GanadorSorteo {
  ganador_id: number;
  participante_id: number;
  cedula: string;
  nombre_completo: string;
  estado_proceso: string;
  fecha_ganador: string;
  fecha_aprobacion: string | null;
  fecha_pago: string | null;
}

export interface GanadoresSorteoResponse {
  total_ganadores: number;
  ganadores: GanadorSorteo[];
}

/** Ganador que falta por recibir su premio: sin aprobar, o aprobado y sin pagar. */
export interface PendienteSorteo {
  ganador_id: number;
  sorteo_id: number;
  nombre_sorteo: string;
  numero_evento: number | null;
  premio_a_sortear: string;
  tipo_premio: TipoPremio;
  cedula: string;
  nombre_completo: string;
  estado_proceso: string;
  fecha_ganador: string;
}

/** Persona que se quitó como ganadora de un sorteo. */
export interface ExcluidoSorteo {
  excluido_id: number;
  sorteo_id: number;
  nombre_sorteo: string;
  cedula: string;
  nombre_completo: string;
  /** false = vuelve a participar. */
  esta_excluido: boolean;
  fecha_exclusion: string;
}

export interface EjecutarSorteoResponse {
  ganadores_seleccionados: number;
  estado: string;
  ganadores: GanadorSorteo[];
}

export interface ParticipanteMostrado {
  participante_id: number;
  cedula: string;
  nombre_completo: string;
}

export interface GanadorManual extends ParticipanteMostrado {
  ganador_id: number;
  sorteo_estado: string;
}

export interface EliminarGanadorResponse {
  nombre_completo: string;
  estado_sorteo: string; // estado en que queda el sorteo
}

export interface LimpiarGanadoresResponse {
  cantidad_ganadores_eliminados: number;
}

export interface EliminarSorteoResponse {
  cantidad_ganadores_eliminados: number;
  premios_devueltos_al_almacen: number;
}
