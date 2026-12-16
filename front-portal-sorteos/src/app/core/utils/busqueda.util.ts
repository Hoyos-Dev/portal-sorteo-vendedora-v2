function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** Filas cuyos campos contienen el texto. No distingue tildes ni mayúsculas. */
export function filtrarPorTexto<T>(filas: T[], texto: string, campos: (fila: T) => (string | number | null | undefined)[]): T[] {
  const buscado = normalizar(texto.trim());
  if (!buscado) return filas;
  return filas.filter((fila) => normalizar(campos(fila).join(' ')).includes(buscado));
}
