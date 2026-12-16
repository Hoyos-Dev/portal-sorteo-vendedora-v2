# Portal de Sorteos Gane (front)

Angular 21, PrimeNG (estructura) y Tailwind (estilos). La dirección de la API sale de `src/environments/api-url.ts`: abierto en el 4200 usa `http://127.0.0.1:8000`; en el 4201 (servidor), el puerto 8001 del mismo equipo (127.0.0.1 y no `localhost`: en Windows cada conexión nueva tardaba 0,2 s más).

## Ejecutar

- Con doble clic: `inicio/Iniciar Front Portal Sorteos.bat`
- A mano: `npm ci` (solo la primera vez) y `npm run portal` (optimizado, para usar el portal) o `npm start` (para desarrollar). Abre en `http://localhost:4200`.
- Para que entren otros computadores: `inicio/Iniciar Front Portal Sorteos - Servidor.bat` o `npm run servidor` (puerto 4201). No se recarga solo si cambia el código.
- Para apagarlo: `inicio/Detener Front Portal Sorteos.bat` (o `- Servidor.bat`). Cierra su ventana.
- Compilar: `npm run build`. El resultado queda en `dist/portal-sorteos-gane`.

## Estructura

| Carpeta | Contenido |
|---|---|
| `src/app/core/constants` | Textos, estados, tipos y módulos con sus roles. Un solo lugar para cada uno |
| `src/app/core/models` | Modelos de los datos del API |
| `src/app/core/services` | Las únicas clases que llaman al API |
| `src/app/core/utils` | Formatos, búsqueda, permisos, descargas y mensajes de error |
| `src/app/shared` | Componentes que usan varias pantallas |
| `src/app/modules/<modulo>/pages` | Página: carga los datos y llama a los servicios |
| `src/app/modules/<modulo>/components` | Solo muestran datos y emiten eventos |

## Agregar una pantalla

1. Agregar el módulo en `core/constants/modulos.const.ts`: de ahí salen el menú, las tarjetas del inicio y los permisos.
2. Agregar la ruta en `app.routes.ts`, dentro de las que usan `LayoutComponent` y con el mismo `path`.
3. Usar las piezas comunes: `app-pagina` (título y acción principal), `app-stats`, `app-card`, `p-table appTabla`, `app-buscador`, `app-panel-formulario` y `app-campo`.

## Estilo

Propio del portal: alegre, fondo claro y colores planos, sin degradados. No sigue el aspecto del PAU.

- Cada módulo tiene su color en `modulos.const.ts`; las clases de cada color están en `core/constants/colores.const.ts`.
- Amarillo Gane (`gane-yellow`) con texto azul oscuro para jugar; azul (`primary`) para las demás acciones.
- Todo el texto va en Poppins, menos la frase del inicio (`font-cartel`). La imagen de fondo va solo en el inicio y el login.

## Reglas

- **No modificar `modules/game/components/view-game`** sin pedido expreso. Es la única pantalla con NgModule, Material (solo el spinner) y SCSS propio. `src/styles.css` conserva su apariencia.
- `AppComponent` va sin `OnPush`: si se le pone, `view-game` deja de refrescarse y parece que el juego demora.
- `view-game` importa `core/services/sorteos.service`, `shared/services/modal.service`, `game/domain/models` y `edit-sorteo-modal`: esos archivos no se mueven.
- Los estilos van con clases de Tailwind. `src/styles.css` es solo para lo que no se puede hacer en el template. La otra excepción es el comprobante (`voucher`), que necesita reglas de impresión.
- Si cambian las teclas del juego o las reglas del back, actualizar `shared/guia-juego/guia-juego.const.ts`.
