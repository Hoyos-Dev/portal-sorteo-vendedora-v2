// view-game importa este tipo desde aquí
export interface Ganador {
  ganador_id?: number;
  participante_id: number;
  cedula: string;
  nombre_completo: string;
  fecha_ganador?: string;
  valor_premio?: number;
}
