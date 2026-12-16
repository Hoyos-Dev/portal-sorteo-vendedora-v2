export type FilaExcel = Record<string, string | number>;

/** Guarda en el computador un archivo recibido del API. */
export function descargarBlob(blob: Blob, nombre: string): void {
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  URL.revokeObjectURL(url);
}

/** Arma un Excel con las filas recibidas. La librería se descarga solo la primera vez que se usa. */
export async function descargarExcel(filas: FilaExcel[], hoja: string, archivo: string): Promise<void> {
  const XLSX = await import('xlsx');
  const contenido = XLSX.utils.json_to_sheet(filas);
  contenido['!cols'] = Object.keys(filas[0] ?? {}).map((columna) => ({
    wch: Math.min(40, Math.max(columna.length, ...filas.slice(0, 200).map((f) => String(f[columna]).length)) + 2),
  }));
  const libro = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(libro, contenido, hoja);
  XLSX.writeFile(libro, `${archivo}_${new Date().toLocaleDateString('sv-SE')}.xlsx`);
}
