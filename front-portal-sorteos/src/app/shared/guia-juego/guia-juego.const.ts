// Textos de la guía del juego.
// Si cambian las teclas en view-game o la lógica de sorteos en el back, actualizarlos aquí.

export interface Comando {
  teclas: string[];
  titulo: string;
  detalle: string;
}

export interface ModoJuego {
  nombre: string;
  icono: string;
  resumen: string;
  comandos: Comando[];
}

interface GrupoReglas {
  titulo: string;
  icono: string;
  reglas: { pregunta: string; respuesta: string }[];
}

export const MODOS: ModoJuego[] = [
  {
    nombre: 'Aleatorio normal',
    icono: 'pi-sparkles',
    resumen: 'Cada jugada saca la cantidad configurada en "Ganadores por jugada".',
    comandos: [
      {
        teclas: ['ESPACIO'],
        titulo: 'Sacar ganadores',
        detalle: 'Si ya hay nombres en pantalla, los quita y saca los siguientes de una vez.',
      },
    ],
  },
  {
    nombre: 'Manual espontáneo',
    icono: 'pi-user',
    resumen: 'Usted decide cuándo solo se muestra un nombre y cuándo hay ganador.',
    comandos: [
      { teclas: ['P'], titulo: 'Mostrar participante', detalle: 'Muestra un nombre, pero no queda como ganador.' },
      {
        teclas: ['G'],
        titulo: 'Sacar ganador',
        detalle: 'Saca un nombre al azar, no necesariamente el que se mostró con P, y lo deja como ganador.',
      },
      { teclas: ['ESPACIO'], titulo: 'Limpiar pantalla', detalle: 'Quita el nombre que se está viendo.' },
    ],
  },
  {
    nombre: 'Ver de nuevo',
    icono: 'pi-replay',
    resumen: 'Repite los ganadores que ya salieron, sin sortear otra vez.',
    comandos: [
      {
        teclas: ['ESPACIO'],
        titulo: 'Mostrar el siguiente',
        detalle: 'Va del primero al último que salió. No arranca solo: usted da inicio.',
      },
    ],
  },
];

export const COMANDOS_GENERALES: Comando[] = [
  { teclas: ['←', '→'], titulo: 'Recorrer ganadores', detalle: 'Anterior y siguiente, sin animación ni audio.' },
  { teclas: ['↑', '↓'], titulo: 'Elegir uno', detalle: 'Cuando hay varios en pantalla. Se marca con borde amarillo.' },
  { teclas: ['X', 'X'], titulo: 'Borrar ganador', detalle: 'Se presiona dos veces. Mire los pasos más abajo.' },
  { teclas: ['E'], titulo: 'Editar sorteo', detalle: 'Solo si el sorteo está activo.' },
  { teclas: ['A'], titulo: 'Pasar a aleatorio', detalle: 'Cambia a sorteo normal (se juega con ESPACIO).' },
  { teclas: ['M'], titulo: 'Pasar a manual', detalle: 'Cambia a manual espontáneo (se juega con P y G).' },
  { teclas: ['L'], titulo: 'Pendientes', detalle: 'Muestra, como créditos, los ganadores de todos los sorteos sin aprobar o sin pagar: documento, nombre y premio. ESC o L la cierran; R recarga la pantalla.' },
  { teclas: ['O'], titulo: 'Ocultar información', detalle: 'Esconde el nombre del sorteo, los ganadores y el tipo (A/M).' },
  { teclas: ['V'], titulo: 'Ver información', detalle: 'Vuelve a mostrar lo que se ocultó con O.' },
  { teclas: ['R'], titulo: 'Recargar', detalle: 'Igual que F5. No funciona mientras gira la animación.' },
  { teclas: ['N.º', 'Enter'], titulo: 'Cambiar de sorteo', detalle: 'Pase el mouse por la esquina inferior derecha, escriba el número del sorteo y presione Enter.' },
  { teclas: ['A', 'Enter'], titulo: 'Vista manager', detalle: 'En ese mismo campo: deja la pantalla sin sorteo, lista para escribir otro número. También se entra con el botón Vista manager.' },
  { teclas: ['F11'], titulo: 'Pantalla completa', detalle: 'La misma tecla sirve para salir.' },
  { teclas: ['ESC'], titulo: 'Salir', detalle: 'Vuelve a la lista de sorteos.' },
];

export const PASOS_BORRAR = [
  { titulo: 'Elija a la persona', detalle: 'Con ↑ ↓ si hay varios. Si hay uno solo, siga al paso 2.' },
  { titulo: 'Primera X', detalle: 'El nombre se atenúa. Cualquier otra tecla cancela.' },
  { titulo: 'Segunda X', detalle: 'Se borra solo esa persona y no se puede deshacer.' },
];

export const NOTAS_BORRAR = [
  'Saque el reemplazo con ESPACIO, o con G en los manuales.',
  'Esa persona no vuelve a salir en ese sorteo. "Limpiar ganadores" la habilita otra vez.',
  'No se puede borrar si el premio ya fue aprobado o pagado.',
  'En "Ver de nuevo" se puede borrar, pero el reemplazo se saca entrando a jugar el sorteo.',
];

export const PASOS_PREMIO = [
  {
    nombre: 'Monetario',
    icono: 'pi-dollar',
    pasos: 'En proceso → Aprobado → Pagado',
    detalle: 'Se aprueba con su valor y después se paga.',
  },
  { nombre: 'Físico', icono: 'pi-box', pasos: 'En proceso → Aprobado', detalle: 'Solo se aprueba. No pasa por pago.' },
  { nombre: 'Bono', icono: 'pi-ticket', pasos: 'Pagado', detalle: 'Queda pagado apenas sale el ganador.' },
];

export const GRUPOS_REGLAS: GrupoReglas[] = [
  {
    titulo: 'Quién participa',
    icono: 'pi-users',
    reglas: [
      {
        pregunta: '¿Alguien puede ganar dos veces?',
        respuesta: 'No. Quien ya ganó en cualquier sorteo no vuelve a salir en ninguno, mientras siga en la lista de ganadores.',
      },
      {
        pregunta: '¿Qué pasa si el sorteo tiene una base de participantes?',
        respuesta:
          'Solo juegan las personas de esa base. Cada fila del archivo es una oportunidad: quien aparece 3 veces tiene más opciones, pero gana una sola vez.',
      },
      {
        pregunta: '¿Y si no tiene base?',
        respuesta: 'Juegan todas las personas registradas en el portal, cada una con una sola oportunidad.',
      },
      {
        pregunta: '¿Qué pasa con una persona borrada con X?',
        respuesta: 'No vuelve a salir en ese sorteo, pero sí puede ganar en los demás.',
      },
    ],
  },
  {
    titulo: 'Durante el juego',
    icono: 'pi-play-circle',
    reglas: [
      {
        pregunta: '¿Cuándo se finaliza un sorteo?',
        respuesta:
          'Cuando llega al "Máximo de ganadores". Desde ahí no salen más nombres, pero puede recorrer los ganadores con las flechas o usar "Ver de nuevo".',
      },
      {
        pregunta: '¿Qué pasa si faltan menos ganadores de los que se muestran?',
        respuesta: 'Salen solo los que faltan. Si muestra de a 2 y falta 1, sale 1.',
      },
      {
        pregunta: '¿Qué pasa si ya no quedan participantes?',
        respuesta: 'No sale ningún nombre ni aparece un mensaje en pantalla. El sorteo sigue activo.',
      },
      {
        pregunta: '¿Qué pasa si salgo con ESC a mitad del sorteo?',
        respuesta: 'No se pierde nada. Los ganadores quedan guardados desde que empieza la animación y puede seguir después.',
      },
      {
        pregunta: 'En el manual, ¿quien se muestra con P puede ganar después?',
        respuesta: 'Sí. Con P no queda registrado, así que sigue participando y hasta puede volver a mostrarse.',
      },
      {
        pregunta: '¿Qué pasa si borro un ganador de un sorteo finalizado?',
        respuesta:
          'El sorteo vuelve a quedar activo para sacar el reemplazo. El premio sigue reservado. Si otro sorteo activo ya usa su número del evento, queda sin número.',
      },
    ],
  },
  {
    titulo: 'Crear y editar',
    icono: 'pi-pencil',
    reglas: [
      {
        pregunta: '¿Cuántos ganadores puedo mostrar a la vez?',
        respuesta: 'De 1 a 5, sin pasar del máximo de ganadores. En el manual espontáneo siempre es 1.',
      },
      {
        pregunta: '¿Qué pasa con el inventario al crear un sorteo?',
        respuesta:
          'Se reservan de una vez tantos premios como el máximo de ganadores. Si no alcanzan, no deja crearlo. Los premios sin límite no se descuentan.',
      },
      {
        pregunta: '¿Puedo cambiar el máximo después?',
        respuesta:
          'Sí, si está activo. Si lo sube reserva más premios y si lo baja devuelve los que sobran. No puede quedar por debajo de los ganadores que ya salieron.',
      },
      {
        pregunta: '¿Se puede repetir el número en el evento?',
        respuesta: 'No entre sorteos activos. Cuando un sorteo finaliza, su número queda libre.',
      },
    ],
  },
  {
    titulo: 'Limpiar y eliminar',
    icono: 'pi-trash',
    reglas: [
      {
        pregunta: '¿Qué hace "Limpiar ganadores"?',
        respuesta:
          'Borra todos los ganadores del sorteo y lo deja activo. Todos vuelven a participar, también los borrados con X. Los premios siguen reservados. No se puede deshacer.',
      },
      {
        pregunta: '¿Qué pasa si elimino el sorteo?',
        respuesta: 'Se borra con todos sus ganadores y los premios reservados vuelven al inventario. No se puede deshacer.',
      },
      {
        pregunta: '¿Puedo limpiar o eliminar un sorteo con premios aprobados o pagados?',
        respuesta:
          'No. Si algún premio ya fue aprobado o pagado, el portal no lo permite. Los bonos no cuentan, porque quedan pagados solos.',
      },
      {
        pregunta: '¿Puedo borrar un ganador ya aprobado o pagado?',
        respuesta: 'No. Los bonos sí, porque quedan pagados automáticamente.',
      },
      {
        pregunta: '¿Puedo eliminar un premio o una base que ya usé?',
        respuesta: 'No, mientras algún sorteo los use. Primero se elimina el sorteo.',
      },
    ],
  },
];
