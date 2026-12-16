/** Colores de p-tag. */
export type Severidad = 'success' | 'info' | 'warn' | 'secondary';

interface Estado {
  label: string;
  severity: Severidad;
}

export const ESTADO_SORTEO: Record<string, Estado> = {
  activo: { label: 'Activo', severity: 'success' },
  finalizado: { label: 'Finalizado', severity: 'secondary' },
};

/** Lo que le falta a un ganador pendiente para recibir su premio. */
export const ESTADO_PENDIENTE: Record<string, Estado> = {
  en_proceso: { label: 'Por aprobar', severity: 'warn' },
  aprobado: { label: 'Por pagar', severity: 'info' },
};

export const ESTADO_GANADOR: Record<string, Estado> = {
  en_proceso: { label: 'En proceso', severity: 'warn' },
  aprobado: { label: 'Aprobado', severity: 'info' },
  pagado: { label: 'Pagado', severity: 'success' },
};
