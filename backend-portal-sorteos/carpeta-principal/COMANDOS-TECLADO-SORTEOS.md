# Comandos de teclado en los sorteos (temporal)

Funcionan dentro de la pantalla del juego. Mientras corre la animación solo responden ESC y F11.

## En todos los sorteos

| Tecla | Qué hace |
|---|---|
| **ESC** | Sale a la lista de sorteos. Si está abierta la ventana de edición, solo cierra esa ventana. |
| **F11** | Pantalla completa. |
| **L** | Muestra los ganadores de **todos** los sorteos que faltan por recibir su premio (sin aprobar, o aprobados y sin pagar), con documento, nombre y premio. No depende del sorteo en pantalla y funciona también en la vista manager. Si no caben, bajan despacio como créditos de película. **ESC** o **L** la cierran; **R** recarga la pantalla (la lista se cierra). |
| **O** | Oculta la información de las esquinas: nombre del sorteo, contador de ganadores y tipo (A/M). Se mantiene al cambiar de sorteo. |
| **V** | Vuelve a mostrar esa información. |
| **R** | Recarga la pantalla, igual que F5. |
| **E** | Abre la edición del sorteo (solo si está activo). |
| **A** | Cambia el sorteo a aleatorio normal (solo si está activo). |
| **M** | Cambia el sorteo a manual espontáneo, con un ganador por jugada (solo si está activo). |
| **←** | Muestra el ganador anterior. |
| **→** | Muestra el ganador siguiente. |
| **↑ ↓** | Con varios ganadores en pantalla, elige uno (borde amarillo). |
| **X** | Borra al ganador que se ve en pantalla, o al elegido si hay varios. Se presiona **dos veces**. |

## Según el tipo de sorteo

| Tecla | Aleatorio normal | Manual espontáneo | "Ver de nuevo" |
|---|---|---|---|
| **ESPACIO** | Ejecuta el sorteo. Si hay un nombre en pantalla, lo quita y **saca el siguiente de una vez**. | Solo quita el nombre de la pantalla. | Muestra los ganadores del primero al último que salió. No arranca solo. |
| **P** | No hace nada | Muestra un participante, sin hacerlo ganador. | No hace nada |
| **G** | No hace nada | Saca un ganador. | No hace nada |

## Recorrer los ganadores (← →)

- Si no hay un ganador en pantalla, cualquiera de las dos muestra el último que salió.
- Si hay varios en pantalla, entra a verlos uno por uno.
- Al llegar al primero o al último, se queda ahí.
- Muestra el nombre directo, sin animación, audio ni confeti.

## Borrar un ganador (X)

1. Si hay **varios** en pantalla, elige uno con **↑ ↓**. La primera **↓** elige el segundo y la primera **↑** elige el primero. Si hay uno solo, no hay que elegir.
2. Primera **X**: el nombre se ve atenuado.
3. Segunda **X**: se borra. **Cualquier otra tecla cancela**, incluso ESC.

Después de borrar:

- Solo se quita esa persona. Si había más en pantalla, siguen ahí.
- Saca el reemplazo con **ESPACIO** (aleatorio normal) o con **G** (manual).
- Esa persona no vuelve a salir en ese sorteo. "Limpiar Ganadores" la habilita otra vez.
- Si el sorteo estaba finalizado, queda activo.
- En "Ver de nuevo" se puede borrar, pero para sacar el reemplazo hay que salir y entrar a jugar.

No se borra si el premio ya fue aprobado o pagado: el nombre vuelve a verse normal. Tampoco se borra a un participante mostrado con **P**, porque no es ganador.

## Cambiar de sorteo

Lleva el mouse a la esquina **inferior derecha**, escribe el número del evento y presiona **Enter**. Mientras el mouse esté ahí, ← y → mueven el cursor del campo y no recorren ganadores.

Si en ese campo escribes **A** y presionas **Enter**, la pantalla queda sin sorteo (vista manager), lista para escribir otro número. A la vista manager también se entra con el botón **Vista manager** del módulo Sorteos.
