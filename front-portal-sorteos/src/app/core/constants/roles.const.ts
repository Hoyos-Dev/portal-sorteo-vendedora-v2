import { Rol } from '../models/usuario.model';

export const ROLES: { value: Rol; label: string; conContrasena?: boolean }[] = [
  { value: 'auditoria', label: 'Aprobador' },
  { value: 'tesoreria', label: 'Pagos' },
  { value: 'sorteos', label: 'Sorteos', conContrasena: true },
  { value: 'admin', label: 'Admin', conContrasena: true },
];
