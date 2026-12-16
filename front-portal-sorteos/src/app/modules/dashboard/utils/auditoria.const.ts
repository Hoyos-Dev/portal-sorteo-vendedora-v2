import { Severidad } from '../../../core/constants/estados.const';
import { DIAS_LIMITE, Revision, Situacion } from './auditoria.util';

/** Los colores de `barra` se validaron para daltonismo en este orden. */
export const SITUACIONES: { clave: Situacion; label: string; severity: Severidad; barra: string }[] = [
  { clave: 'por_aprobar', label: 'Por aprobar', severity: 'warn', barra: 'bg-[#e8890c]' },
  { clave: 'por_pagar', label: 'Por pagar', severity: 'info', barra: 'bg-[#1f5fd0]' },
  { clave: 'entregado', label: 'Entregado', severity: 'success', barra: 'bg-[#0f9d76]' },
];

export const REVISIONES: { clave: Revision; label: string; detalle: string; icono: string }[] = [
  {
    clave: 'mismo_usuario',
    label: 'Mismo usuario aprobó y pagó',
    detalle: 'Lo normal es que lo hagan dos usuarios distintos.',
    icono: 'pi-user-minus',
  },
  {
    clave: 'gano_varias',
    label: 'Ganó más de una vez',
    detalle: 'La misma cédula tiene varios premios.',
    icono: 'pi-clone',
  },
  {
    clave: 'demorado',
    label: `Pendiente hace más de ${DIAS_LIMITE} días`,
    detalle: 'Falta aprobar o pagar el premio.',
    icono: 'pi-clock',
  },
];
