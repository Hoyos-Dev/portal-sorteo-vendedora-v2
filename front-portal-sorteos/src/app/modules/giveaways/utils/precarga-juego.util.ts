// Guardar la imagen evita que el navegador la descarte antes de abrir el juego
let fondoJuego: HTMLImageElement | undefined;
let fondoPendientes: HTMLImageElement | undefined;

/**
 * Deja listo el fondo del juego para que aparezca apenas se haga clic en Jugar.
 * Precarga solo el que va a usar esta pantalla: la misma regla del scss de view-game.
 */
export function precargarFondoJuego(): void {
  if (fondoJuego) return;
  const cuadrada = window.matchMedia('(max-aspect-ratio: 5/3)').matches;
  fondoJuego = new Image();
  fondoJuego.src = cuadrada
    ? 'assets/images/images-portal/sorteo-bg-festival-estrellas-4x3.png'
    : 'assets/images/images-portal/sorteo-bg-festival-estrellas.png';
  // Fondo del listado de pendientes (tecla L)
  fondoPendientes = new Image();
  fondoPendientes.src = cuadrada
    ? 'assets/images/images-portal/sorteo-bg-pendientes-4x3.png'
    : 'assets/images/images-portal/sorteo-bg-pendientes.png';
}
