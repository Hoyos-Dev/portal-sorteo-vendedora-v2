/** Colores del portal. Cada módulo y cada cifra usa uno; siempre planos, sin degradados. */
export type Color = 'azul' | 'amarillo' | 'rosa' | 'violeta' | 'naranja' | 'verde' | 'celeste' | 'blanco';

interface ClasesColor {
  /** Cuadro del ícono. */
  icono: string;
  /** Fondo claro: opción activa del menú y tarjetas del inicio. */
  suave: string;
  borde: string;
}

// Clases completas: Tailwind no reconoce nombres armados por partes
export const COLORES: Record<Color, ClasesColor> = {
  azul: { icono: 'bg-blue-600 text-white', suave: 'bg-blue-100', borde: 'border-blue-200 hover:border-blue-600' },
  amarillo: { icono: 'bg-gane-yellow text-blue-950', suave: 'bg-yellow-100', borde: 'border-yellow-300 hover:border-yellow-500' },
  rosa: { icono: 'bg-pink-600 text-white', suave: 'bg-pink-100', borde: 'border-pink-200 hover:border-pink-600' },
  violeta: { icono: 'bg-violet-600 text-white', suave: 'bg-violet-100', borde: 'border-violet-200 hover:border-violet-600' },
  naranja: { icono: 'bg-orange-600 text-white', suave: 'bg-orange-100', borde: 'border-orange-200 hover:border-orange-600' },
  verde: { icono: 'bg-green-600 text-white', suave: 'bg-green-100', borde: 'border-green-200 hover:border-green-600' },
  celeste: { icono: 'bg-sky-600 text-white', suave: 'bg-sky-100', borde: 'border-sky-200 hover:border-sky-600' },
  blanco: { icono: 'bg-gray-100 text-gray-700', suave: 'bg-white', borde: 'border-gray-200 hover:border-gray-500' },
};
