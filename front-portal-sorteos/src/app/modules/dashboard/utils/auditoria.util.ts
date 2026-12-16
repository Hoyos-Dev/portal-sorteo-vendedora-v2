import { TIPOS_PREMIO } from '../../../core/constants/premio.const';
import { GanadorResponse } from '../../../core/models/ganador.model';
import { valorDelPremio } from '../../../core/utils/formato.util';

/** En qué va el premio. Los físicos se entregan al aprobarlos: no pasan por pago. */
export type Situacion = 'por_aprobar' | 'por_pagar' | 'entregado';
export type Revision = 'mismo_usuario' | 'gano_varias' | 'demorado';

export const DIAS_LIMITE = 3;

const MS_POR_DIA = 24 * 60 * 60 * 1000;

export interface GanadorAuditoria extends GanadorResponse {
  situacion: Situacion;
  /** En pesos. 0 en físicos y bonos. */
  dinero: number;
  revisiones: Revision[];
}

/** Cómo va la entrega de un grupo de premios. */
export interface Avance {
  nombre: string;
  total: number;
  conteo: Record<Situacion, number>;
}

export interface GestionUsuario {
  usuario: string;
  aprobados: number;
  pagados: number;
  dineroPagado: number;
}

function situacionDe(g: GanadorResponse): Situacion {
  if (g.estado_proceso === 'en_proceso') return 'por_aprobar';
  return g.estado_proceso === 'aprobado' && g.tipo_premio !== 'fisico' ? 'por_pagar' : 'entregado';
}

/** Agrega a cada ganador su situación, el dinero y los motivos para revisarlo. Recibe todos los ganadores. */
export function prepararGanadores(ganadores: GanadorResponse[], ahora = Date.now()): GanadorAuditoria[] {
  const vecesGanadas = new Map<string, number>();
  for (const g of ganadores) vecesGanadas.set(g.cedula, (vecesGanadas.get(g.cedula) ?? 0) + 1);

  return ganadores.map((g) => {
    const situacion = situacionDe(g);
    const revisiones: Revision[] = [];
    if (g.usuario_aprobador && g.usuario_aprobador === g.usuario_pagador) revisiones.push('mismo_usuario');
    if ((vecesGanadas.get(g.cedula) ?? 0) > 1) revisiones.push('gano_varias');

    const enEsperaDesde = new Date(g.fecha_aprobacion ?? g.fecha_ganador).getTime();
    if (situacion !== 'entregado' && ahora - enEsperaDesde > DIAS_LIMITE * MS_POR_DIA) revisiones.push('demorado');

    const dinero = g.tipo_premio === 'monetario' ? (g.valor_premio ?? valorDelPremio(g.premio_a_sortear) ?? 0) : 0;
    return { ...g, situacion, dinero, revisiones };
  });
}

export function sumarDinero(ganadores: GanadorAuditoria[], pagado: boolean): number {
  return ganadores.reduce((suma, g) => suma + ((g.situacion === 'entregado') === pagado ? g.dinero : 0), 0);
}

function avanceDe(nombre: string, ganadores: GanadorAuditoria[]): Avance {
  const conteo = { por_aprobar: 0, por_pagar: 0, entregado: 0 };
  for (const g of ganadores) conteo[g.situacion]++;
  return { nombre, total: ganadores.length, conteo };
}

/** Un renglón por sorteo, primero los que tienen más premios sin entregar. */
export function avancePorSorteo(ganadores: GanadorAuditoria[]): Avance[] {
  const sorteos = new Map<number, GanadorAuditoria[]>();
  for (const g of ganadores) {
    const lista = sorteos.get(g.sorteo_id);
    if (lista) lista.push(g);
    else sorteos.set(g.sorteo_id, [g]);
  }
  const pendientes = (a: Avance) => a.total - a.conteo.entregado;
  return [...sorteos.values()]
    .map((lista) => avanceDe(lista[0].nombre_sorteo, lista))
    .sort((a, b) => pendientes(b) - pendientes(a) || a.nombre.localeCompare(b.nombre));
}

/** Un renglón por tipo de premio que tenga ganadores, siempre en el mismo orden. */
export function avancePorTipo(ganadores: GanadorAuditoria[]): Avance[] {
  return TIPOS_PREMIO.map(({ value, label }) =>
    avanceDe(
      label,
      ganadores.filter((g) => g.tipo_premio === value),
    ),
  ).filter((a) => a.total > 0);
}

export function gestionPorUsuario(ganadores: GanadorAuditoria[]): GestionUsuario[] {
  const usuarios = new Map<string, GestionUsuario>();
  const buscar = (usuario: string) => {
    const gestion = usuarios.get(usuario) ?? { usuario, aprobados: 0, pagados: 0, dineroPagado: 0 };
    usuarios.set(usuario, gestion);
    return gestion;
  };
  for (const g of ganadores) {
    if (g.usuario_aprobador) buscar(g.usuario_aprobador).aprobados++;
    if (g.usuario_pagador) {
      const gestion = buscar(g.usuario_pagador);
      gestion.pagados++;
      gestion.dineroPagado += g.dinero;
    }
  }
  return [...usuarios.values()].sort((a, b) => a.usuario.localeCompare(b.usuario));
}
