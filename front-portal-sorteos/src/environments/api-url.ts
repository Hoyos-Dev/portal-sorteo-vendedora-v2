const PUERTO_FRONT_SERVIDOR = '4201';

/**
 * La API según cómo se abrió el portal:
 * - Local (4200): la API 8000 de este computador.
 * - Servidor (4201): la API 8001 del computador al que se entró.
 */
function direccionApi({ hostname, port }: Location): string {
  // 127.0.0.1 y no localhost: Windows prueba primero IPv6 y cada conexión nueva tardaba 0,2 s más
  const equipo = hostname === 'localhost' ? '127.0.0.1' : hostname;
  return port === PUERTO_FRONT_SERVIDOR ? `http://${equipo}:8001` : 'http://127.0.0.1:8000';
}

export const API_URL = direccionApi(window.location);
