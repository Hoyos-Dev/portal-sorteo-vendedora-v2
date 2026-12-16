import { LISTA_MODULOS, Modulo } from '../constants/modulos.const';
import { Rol } from '../models/usuario.model';

/** Sin lista de roles, el módulo es para todos. */
export function puedeEntrar(modulo: Modulo, rol: Rol | undefined): boolean {
  return !modulo.roles || (rol !== undefined && modulo.roles.includes(rol));
}

/** Crear, editar, limpiar y eliminar sorteos. El rol "sorteos" solo los juega. */
export function puedeEditarSorteos(rol: Rol | undefined): boolean {
  return rol === 'admin';
}

/** Módulos que se muestran en el inicio y en el menú. */
export function modulosVisibles(rol: Rol | undefined): Modulo[] {
  return LISTA_MODULOS.filter((m) => puedeEntrar(m, rol));
}
