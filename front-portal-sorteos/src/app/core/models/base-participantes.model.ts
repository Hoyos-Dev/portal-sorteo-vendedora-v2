export interface BaseParticipantes {
  base_id: number;
  nombre_base: string;
  descripcion: string | null;
  total_participantes: number;
  fecha_creacion: string;
}

export interface BaseParticipantesCreate {
  nombre_base: string;
  descripcion: string;
}

export interface ParticipanteEnBase {
  participante_id: number;
  cedula: string;
  nombre_completo: string;
  fecha_asignacion: string | null;
}

export interface CargaArchivoResponse {
  participantes_nuevos: number;
  participantes_existentes: number;
  participantes_asignados: number;
  total_en_base: number;
}
