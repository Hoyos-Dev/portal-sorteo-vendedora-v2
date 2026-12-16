import { Rol } from '../models/usuario.model';
import { Color } from './colores.const';

export interface Modulo {
  path: string;
  titulo: string;
  descripcion: string;
  icono: string;
  color: Color;
  /** Roles que pueden entrar. Sin lista: todos. */
  roles?: Rol[];
}

/** Módulos del portal: de aquí salen el menú, las tarjetas del inicio, los títulos y los permisos por rol. */
export const MODULOS = {
  participantes: {
    path: 'participantes',
    titulo: 'Base de datos',
    descripcion: 'Cree bases de participantes y cárguelas desde Excel.',
    icono: 'pi-users',
    color: 'violeta',
    roles: ['admin'],
  },
  almacen: {
    path: 'almacen',
    titulo: 'Inventario',
    descripcion: 'Agregue premios y controle las cantidades disponibles.',
    icono: 'pi-gift',
    color: 'rosa',
    roles: ['admin'],
  },
  sorteos: {
    path: 'ejecutar-sorteo',
    titulo: 'Ejecutar sorteo',
    descripcion: 'Cree los sorteos, juéguelos y consulte los ganadores.',
    icono: 'pi-play-circle',
    color: 'amarillo',
    roles: ['admin', 'sorteos'],
  },
  pendientes: {
    path: 'pendientes',
    titulo: 'Pendientes',
    descripcion: 'Ganadores que faltan por recibir su premio.',
    icono: 'pi-hourglass',
    color: 'azul',
    roles: ['admin', 'sorteos'],
  },
  aprobacion: {
    path: 'aprobacion',
    titulo: 'Aprobación',
    descripcion: 'Revise y apruebe los premios de los ganadores.',
    icono: 'pi-verified',
    color: 'naranja',
    roles: ['admin', 'auditoria'],
  },
  pago: {
    path: 'pago-recibo',
    titulo: 'Pago',
    descripcion: 'Pague los premios aprobados e imprima el comprobante.',
    icono: 'pi-wallet',
    color: 'verde',
    roles: ['admin', 'tesoreria'],
  },
  dashboard: {
    path: 'dashboard',
    titulo: 'Auditoría',
    descripcion: 'Controle qué se entregó, qué falta y quién lo gestionó.',
    icono: 'pi-chart-bar',
    color: 'celeste',
    roles: ['admin', 'auditoria'],
  },
} satisfies Record<string, Modulo>;

export const LISTA_MODULOS: Modulo[] = Object.values(MODULOS);
