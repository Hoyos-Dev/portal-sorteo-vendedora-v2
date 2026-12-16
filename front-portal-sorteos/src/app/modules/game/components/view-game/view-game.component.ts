import { Component, OnInit, OnDestroy, AfterViewInit, AfterViewChecked, HostListener, ViewChild, ViewChildren, QueryList, ElementRef, NgZone, inject } from '@angular/core';
import { Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { map, Subscription, switchMap, throwError } from 'rxjs';
import { SorteosService, SorteoResponse } from '../../../../core/services/sorteos.service';
import { ModalService } from '../../../../shared/services/modal.service';
import { PendienteSorteo, TipoCriterio } from '../../../../core/models/sorteo.model';
import { formatoPremio } from '../../../../core/utils/formato.util';
import { AuthService } from '../../../../core/services/auth.service';
import { puedeEditarSorteos } from '../../../../core/utils/permisos.util';
import { Ganador } from '../../domain/models';
import { EditSorteoModalComponent } from '../../../giveaways/components/edit-sorteo-modal/edit-sorteo-modal.component';
import confetti from 'canvas-confetti';

@Component({
    selector: 'app-view-game',
    templateUrl: './view-game.component.html',
    styleUrls: ['./view-game.component.scss'],
    standalone: false
})
export class ViewGameComponent implements OnInit, AfterViewInit, AfterViewChecked, OnDestroy {
  sorteo: SorteoResponse | null = null;
  ganadores: Ganador[] = [];
  isLoading: boolean = false;
  isPlaying: boolean = false;
  sorteoId: number | null = null;
  mostrarModalEdicion: boolean = false;
  @ViewChild(EditSorteoModalComponent) modalEdicion?: EditSorteoModalComponent;
  
  // Modo replay - para ver ganadores sin ejecutar sorteo
  modoReplay: boolean = false;
  replayIndex: number = 0; // Índice del ganador actual en modo replay
  
  // Modo manual espontáneo
  participanteActual: any = null; // Participante mostrado actualmente (sin ser ganador aún)
  
  
  // Audio para el sorteo
  @ViewChild('audioElement', { static: false }) audioElement!: ElementRef<HTMLAudioElement>;
  audioPath: string = 'assets/audio/sorteo-audio.mp4'; // Ruta del archivo MP4
  
  // Audio para cuando aparece el ganador (aplausos/grito)
  @ViewChild('audioGanadorElement', { static: false }) audioGanadorElement!: ElementRef<HTMLAudioElement>;
  audioGanadorPath: string = 'assets/audio/aplausos-ganador.mp4'; // Ruta del archivo MP4
  
  // Animación
  mostrandoGanadores: boolean = false; // Si está mostrando ganadores (animando o resultado)
  animacionEnCurso: boolean = false; // Si las letras están animando
  ganadoresAnimando: Ganador[] = []; // Ganadores que se están mostrando
  nombresAnimadosHTML: string[] = []; // HTML de cada nombre
  
  // Caracteres aleatorios para la animación
  private readonly RANDOM_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  
  // Intervalo del confeti para poder cancelarlo
  private confetiInterval: any = null;

  // Cambio de sorteo sin salir de la vista
  cambiandoSorteo: boolean = false;
  private cambioSorteoSub?: Subscription;

  // Borrado de ganador con X: la primera lo marca (se atenúa) y la segunda lo borra
  ganadorPorBorrar: number | null = null;
  borrandoGanador: boolean = false;
  // Con varios ganadores en pantalla, el elegido con las flechas arriba/abajo
  ganadorSeleccionado: number | null = null;

  // Teclas A y M: cambian el tipo de sorteo sin abrir la configuración
  cambiandoTipo: boolean = false;

  // Tecla O oculta el tipo, el nombre del sorteo y el contador; V los vuelve a mostrar. Se mantiene al cambiar de sorteo
  infoOculta: boolean = false;

  // Tecla L: los ganadores de todos los sorteos que aún no reciben su premio, como los créditos de una película
  listaPendientesAbierta: boolean = false;
  cargandoPendientes: boolean = false;
  pendientes: PendienteSorteo[] = [];
  // Abierto con "Proyectar" desde el módulo Pendientes: al cerrar la lista se vuelve allá
  private desdePendientes: boolean = false;
  @ViewChild('creditosVentana') creditosVentana?: ElementRef<HTMLElement>;
  @ViewChild('inputSorteo') inputSorteo?: ElementRef<HTMLInputElement>;
  // Nombres en pantalla: siempre en un renglón; si no caben en el cuadro se achican lo justo
  @ViewChildren('nombreGanador') nombresGanador?: QueryList<ElementRef<HTMLElement>>;
  private escalasNombre = new Map<string, number>();
  private pendientesSub?: Subscription;
  // Bajada automática: arranca en el primero, baja despacio y al final vuelve arriba.
  // Con la rueda del mouse se mueve a mano y la bajada espera unos segundos
  private readonly zona = inject(NgZone);
  private readonly CREDITOS_PIXELES_POR_SEGUNDO = 45;
  private readonly CREDITOS_PAUSA_INICIO = 3000; // ms quieta arriba antes de bajar
  private readonly CREDITOS_PAUSA_FINAL = 4000; // ms quieta al final antes de volver arriba
  private readonly CREDITOS_PAUSA_MANUAL = 4000; // ms sin bajar después de usar la rueda
  private creditosFrame: number | null = null;
  private creditosPausaHasta: number = 0;
  private creditosPosicion: number = 0;
  private creditosVolverArriba: boolean = false;
  private readonly usuario = inject(AuthService).currentUser;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private sorteosService: SorteosService,
    private modalService: ModalService,
    private location: Location
  ) {}

  // Escuchar eventos del teclado - SOLO Espacio y Esc funcionan
  @HostListener('document:keydown', ['$event'])
  handleKeyboardEvent(event: KeyboardEvent) {
    // Permitir F11 para pantalla completa (antes de cualquier bloqueo)
    if (event.key === 'F11' || event.code === 'F11') {
      // Permitir que F11 funcione normalmente (no prevenir el comportamiento por defecto)
      return;
    }
    
    // Con el modal de edición abierto el teclado es para el formulario; ESC solo cierra el modal
    if (this.mostrarModalEdicion) {
      // defaultPrevented: ESC ya se usó para cerrar una lista desplegable
      if (event.key === 'Escape' && !event.defaultPrevented && !this.modalEdicion?.isSaving) {
        event.preventDefault();
        this.modalEdicion?.onClose();
      }
      return;
    }
    
    // Lista de pendientes abierta: ESC o L la cierran, R recarga la página (la lista se cierra)
    // y las demás teclas no hacen nada
    if (this.listaPendientesAbierta) {
      event.preventDefault();
      event.stopPropagation();
      const conModificadorLista = event.ctrlKey || event.altKey || event.metaKey;
      if (['Escape', 'Esc', 'l', 'L'].includes(event.key)) {
        this.cerrarPendientes();
      } else if (!conModificadorLista && !event.repeat && (event.key === 'r' || event.key === 'R')) {
        window.location.reload();
      }
      return;
    }

    // Mientras se cambia de sorteo o se borra un ganador no se puede jugar
    if ((this.cambiandoSorteo || this.borrandoGanador) && event.key !== 'Escape' && event.key !== 'Esc') {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    
    const conModificador = event.ctrlKey || event.altKey || event.metaKey;
    const esTeclaX = !conModificador && (event.key === 'x' || event.key === 'X');

    // Con un ganador marcado para borrar: X lo borra, cualquier otra tecla solo cancela
    if (this.ganadorPorBorrar !== null) {
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return; // Dejar X presionada no cuenta como segunda vez
      if (esTeclaX) {
        this.borrarGanadorMarcado();
      } else {
        this.ganadorPorBorrar = null;
      }
      return;
    }

    // X marca el ganador en pantalla; izquierda/derecha recorren los ganadores del sorteo;
    // arriba/abajo eligen uno cuando hay varios en pantalla
    if (esTeclaX || ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault();
      event.stopPropagation();
      if (this.animacionEnCurso || this.isPlaying || this.isLoading) return;
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        this.seleccionarEnPantalla(event.key === 'ArrowDown' ? 1 : -1);
      } else if (!esTeclaX) {
        this.navegarGanadores(event.key === 'ArrowRight' ? 1 : -1);
      } else if (!event.repeat) {
        this.marcarGanadorPorBorrar();
      }
      return;
    }

    // Modo manual espontáneo: manejar teclas P y G
    if (this.esSorteoManualEspontaneo && !this.modoReplay) {
      if (event.key === 'p' || event.key === 'P') {
        // Tecla P para mostrar participante (sin marcarlo como ganador)
        if (!this.animacionEnCurso && !this.isPlaying && this.sorteo && this.sorteo.estado_sorteo === 'activo') {
          event.preventDefault();
          event.stopPropagation();
          this.mostrarParticipanteManual();
        }
        return;
      } else if (event.key === 'g' || event.key === 'G') {
        // Tecla G para seleccionar un ganador aleatorio
        if (!this.animacionEnCurso && !this.isPlaying && this.sorteo && this.sorteo.estado_sorteo === 'activo') {
          event.preventDefault();
          event.stopPropagation();
          this.marcarGanadorManual();
        }
        return;
      }
    }
    
    // Solo permitir Espacio y Esc, bloquear todas las demás teclas
    if (event.key === 'Escape' || event.key === 'Esc') {
      // ESC para salir
      event.preventDefault();
      event.stopPropagation();
      this.volver();
    } else if (!conModificador && (event.key === 'l' || event.key === 'L')) {
      // Tecla L: los que faltan por aprobar o pagar, de todos los sorteos. También en la vista manager
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat && !this.animacionEnCurso && !this.isPlaying && !this.cambiandoSorteo) {
        this.abrirPendientes();
      }
    } else if (!conModificador && ['o', 'O', 'v', 'V'].includes(event.key)) {
      // O = ocultar, V = volver a ver. Solo cambia lo que se ve: funciona también durante la animación
      event.preventDefault();
      event.stopPropagation();
      this.infoOculta = event.key.toLowerCase() === 'o';
    } else if (!conModificador && (event.key === 'a' || event.key === 'A' || event.key === 'm' || event.key === 'M')) {
      // A = aleatorio (sorteo normal), M = manual espontáneo
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        this.cambiarTipoSorteo(event.key.toLowerCase() === 'm' ? 'manual_espontaneo' : 'por_nombre');
      }
    } else if (!conModificador && (event.key === 'e' || event.key === 'E')) {
      // Tecla E para abrir la edición del sorteo
      if (!this.mostrarModalEdicion && this.sorteo && this.sorteo.estado_sorteo === 'activo' && !this.animacionEnCurso && !this.isPlaying) {
        event.preventDefault();
        event.stopPropagation();
        this.editarSorteo();
      }
    } else if (!conModificador && (event.key === 'r' || event.key === 'R')) {
      // Tecla R para recargar la página, como F5. No durante una jugada, para no perder la revelación
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat && !this.animacionEnCurso && !this.isPlaying) {
        window.location.reload();
      }
    } else if (event.key === ' ' || event.code === 'Space') {
      // Para modo manual espontáneo, el espacio no ejecuta sorteo automático
      if (this.esSorteoManualEspontaneo && !this.modoReplay) {
        // En modo manual, espacio solo oculta el participante mostrado
        if (this.mostrandoGanadores && !this.animacionEnCurso && !this.isPlaying) {
          event.preventDefault();
          event.stopPropagation();
          this.mostrandoGanadores = false;
          this.ganadoresAnimando = [];
          this.nombresAnimadosHTML = [];
          this.participanteActual = null;
          this.detenerAudio();
          this.detenerAudioGanador();
          console.log('🔄 Participante ocultado');
        }
        return;
      }
      // ESPACIO para ejecutar sorteo o iniciar nueva ejecución
      event.preventDefault(); // Evitar scroll
      event.stopPropagation();
      
      // Solo permitir presionar espacio cuando:
      // 1. No hay animación en curso
      // 2. No está jugando
      // 3. La animación ya terminó completamente
      if (this.animacionEnCurso || this.isPlaying) {
        // Bloquear espacio durante la animación
        return;
      }
      
      // Modo replay: mostrar siguiente ganador o volver
      if (this.modoReplay) {
        if (this.mostrandoGanadores) {
          // Ocultar ganadores mostrados
          this.mostrandoGanadores = false;
          this.ganadoresAnimando = [];
          this.nombresAnimadosHTML = [];
          this.detenerAudio();
          this.detenerAudioGanador();
          
          // Mostrar siguiente ganador si hay más
          if (this.replayIndex < this.ganadores.length) {
            this.mostrarSiguienteGanadorReplay();
          } else {
            console.log('🏁 Replay completado - Todos los ganadores mostrados');
          }
        } else if (this.replayIndex < this.ganadores.length) {
          // Continuar mostrando ganadores
          this.mostrarSiguienteGanadorReplay();
        }
        return;
      }
      
      // Si hay ganadores mostrados (animación terminada), ocultarlos y continuar
      if (this.mostrandoGanadores) {
        this.mostrandoGanadores = false;
        this.ganadoresAnimando = [];
        this.nombresAnimadosHTML = [];
        // Detener audios
        this.detenerAudio();
        this.detenerAudioGanador();
        console.log('🔄 Ganadores ocultados');
        
        // Si puede jugar, iniciar nueva ejecución inmediatamente
        if (this.puedeJugar) {
          this.jugar();
        }
      } else if (this.puedeJugar) {
        // Si no hay ganadores mostrados y puede jugar, iniciar sorteo
        this.jugar();
      }
    } else {
      // Bloquear todas las demás teclas
      event.preventDefault();
      event.stopPropagation();
    }
  }

  ngOnInit() {
    // Un aviso del portal (por ejemplo "Sorteo creado") no debe quedar encima del juego
    this.modalService.limpiarAvisos();

    // Obtener ID del sorteo desde la ruta
    this.sorteoId = Number(this.route.snapshot.paramMap.get('id'));
    
    // Verificar si es modo replay
    this.modoReplay = this.route.snapshot.queryParamMap.get('replay') === 'true';
    this.desdePendientes = this.route.snapshot.queryParamMap.get('pendientes') === 'true';
    
    if (this.sorteoId) {
      this.cargarSorteo();
      // En modo replay tampoco arranca solo: ESPACIO muestra el primer ganador
      this.cargarGanadores();
    }
    if (this.desdePendientes) this.abrirPendientes();
    // Sin número es la vista manager: solo el fondo, hasta que se escriba el número de un sorteo
  }

  // Vista manager: el campo del número (invisible, abajo a la derecha) queda listo para escribir
  // sin pasar el mouse. Número + Enter carga el sorteo y desde ahí funcionan todas las teclas
  ngAfterViewInit() {
    if (!this.sorteoId) this.inputSorteo?.nativeElement.focus({ preventScroll: true });
  }

  // Ajusta cada nombre al ancho de su cuadro. El tamaño se calcula con el nombre final (no con las
  // letras al azar de la animación), así no cambia mientras gira, y se guarda hasta que cambie la pantalla
  ngAfterViewChecked() {
    if (!this.mostrandoGanadores || !this.nombresGanador) return;
    this.nombresGanador.forEach((ref, i) => {
      const ganador = this.ganadoresAnimando[i];
      if (!ganador) return;
      const escala = this.escalaNombre(ref.nativeElement, this.obtenerTextoAMostrar(ganador));
      const transformacion = escala < 1 ? `scale(${escala})` : '';
      if (ref.nativeElement.style.transform !== transformacion) ref.nativeElement.style.transform = transformacion;
    });
  }

  @HostListener('window:resize')
  alCambiarTamano(): void {
    this.escalasNombre.clear();
  }

  // 1 si el nombre cabe a tamaño normal; si no, cuánto hay que achicarlo para que quepa en un renglón
  private escalaNombre(nombre: HTMLElement, texto: string): number {
    const clave = `${texto}|${this.sonMultiplesGanadores}`;
    const guardada = this.escalasNombre.get(clave);
    if (guardada !== undefined) return guardada;

    const cuadro = nombre.parentElement;
    if (!cuadro) return 1;
    const estilo = getComputedStyle(cuadro);
    const disponible = cuadro.clientWidth - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight);

    // Copia invisible con el nombre final, para medir su ancho real
    const prueba = nombre.cloneNode(false) as HTMLElement;
    prueba.style.cssText = 'position: absolute; visibility: hidden; width: max-content; transform: none;';
    prueba.innerHTML = this.nombreEnLetras(texto);
    cuadro.appendChild(prueba);
    const natural = prueba.offsetWidth;
    prueba.remove();

    const escala = natural > disponible && disponible > 0 ? disponible / natural : 1;
    this.escalasNombre.set(clave, escala);
    return escala;
  }

  ngOnDestroy() {
    this.cambioSorteoSub?.unsubscribe();
    this.pendientesSub?.unsubscribe();
    this.detenerCreditos();
    
    // Restaurar el cursor del mouse al salir
    this.mostrarCursor();
    
    // Limpiar cualquier animación en curso
    this.mostrandoGanadores = false;
    this.animacionEnCurso = false;
    this.ganadoresAnimando = [];
    this.nombresAnimadosHTML = [];
    this.isPlaying = false;
    
    // Detener y limpiar los audios
    this.detenerAudio();
    this.detenerAudioGanador();
    
    // Limpiar intervalo de confeti
    if (this.confetiInterval) {
      clearInterval(this.confetiInterval);
      this.confetiInterval = null;
    }
  }

  cargarSorteo() {
    if (!this.sorteoId) return;
    
    const idSolicitado = this.sorteoId;
    this.isLoading = true;
    this.sorteosService.obtenerSorteo(this.sorteoId).subscribe({
      next: (sorteo) => {
        // Ignorar respuestas atrasadas de un sorteo del que ya se salió
        if (idSolicitado !== this.sorteoId) {
          this.isLoading = false;
          return;
        }
        this.sorteo = sorteo;
        this.isLoading = false;
        console.log('🎮 Sorteo cargado:', sorteo);
        console.log('🎯 Tipo de criterio:', sorteo.tipo_criterio);
      },
      error: (error) => {
        console.error('Error al cargar sorteo:', error);
        this.isLoading = false;
      }
    });
  }

  // Verificar si es sorteo por dígitos de cédula
  get esSorteoPorDigitos(): boolean {
    return this.sorteo?.tipo_criterio === 'por_digitos_cedula';
  }

  // Verificar si es sorteo manual espontáneo
  get esSorteoManualEspontaneo(): boolean {
    return this.sorteo?.tipo_criterio === 'manual_espontaneo';
  }

  // Obtener texto a mostrar (nombre o dígitos)
  obtenerTextoAMostrar(ganador: any): string {
    if (ganador.digitos_mostrados) {
      return ganador.digitos_mostrados;
    }
    return ganador.nombre_completo || '';
  }

  cargarGanadores(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.sorteoId) {
        resolve();
        return;
      }
      
      const idSolicitado = this.sorteoId;
      this.sorteosService.obtenerGanadoresSorteo(this.sorteoId).subscribe({
        next: (response) => {
          // Ignorar respuestas atrasadas de un sorteo del que ya se salió
          if (idSolicitado !== this.sorteoId) {
            resolve();
            return;
          }
          this.ganadores = response.ganadores || [];
          console.log('🏆 Ganadores cargados:', this.ganadores.length, 'ganadores');
          console.log('📊 Estado actual - Total:', this.totalGanadoresRegistrados, 'Máximo:', this.sorteo?.maximo_ganadores);
          resolve();
        },
        error: (error) => {
          console.error('Error al cargar ganadores:', error);
          reject(error);
        }
      });
    });
  }

  get totalGanadoresRegistrados(): number {
    return this.ganadores.length;
  }

  get puedeJugar(): boolean {
    if (!this.sorteo) return false;
    
    // Si el sorteo está finalizado, no se puede jugar
    if (this.sorteo.estado_sorteo !== 'activo') {
      return false;
    }
    
    // Si maximo_ganadores es null (infinito), siempre se puede jugar si está activo
    if (this.sorteo.maximo_ganadores === null || this.sorteo.maximo_ganadores === undefined) {
      return true;
    }
    
    // Verificar que aún queden ganadores por sortear
    return this.totalGanadoresRegistrados < this.sorteo.maximo_ganadores;
  }

  get ganadoresPorMostrar(): number {
    if (!this.sorteo) return 0;
    // Si maximo_ganadores es null (infinito), usar solo mostrar_ganadores
    if (this.sorteo.maximo_ganadores === null || this.sorteo.maximo_ganadores === undefined) {
      return this.sorteo.mostrar_ganadores;
    }
    const restantes = this.sorteo.maximo_ganadores - this.totalGanadoresRegistrados;
    return Math.min(restantes, this.sorteo.mostrar_ganadores);
  }

  get esUnSoloGanador(): boolean {
    return this.ganadoresAnimando.length === 1;
  }

  get sonMultiplesGanadores(): boolean {
    return this.ganadoresAnimando.length > 1;
  }

  jugar() {
    if (!this.puedeJugar || !this.sorteoId) {
      return;
    }

    this.isPlaying = true;

    // Detener cualquier audio de ganador que esté sonando
    this.detenerAudioGanador();

    // Reproducir audio de la ruleta
    this.reproducirAudio();

    // Ejecutar sorteo en el backend
    this.sorteosService.ejecutarSorteo(this.sorteoId).subscribe({
      next: async (response) => {
        console.log('✅ Sorteo ejecutado:', response);
        console.log('📊 Respuesta backend - Estado:', response.estado, 'Ganadores seleccionados:', response.ganadores_seleccionados);
        
        // Actualizar el estado del sorteo desde la respuesta del backend
        if (this.sorteo) {
          this.sorteo.estado_sorteo = response.estado;
        }
        
        // Recargar el sorteo completo y ganadores, esperar a que terminen
        this.cargarSorteo();
        await this.cargarGanadores();
        
        if (response.ganadores && response.ganadores.length > 0) {
          // Para sorteos por dígitos, mostrar solo los números generados (los que tienen digitos_mostrados pero no participante_id)
          let ganadoresParaMostrar = response.ganadores;
          if (this.esSorteoPorDigitos) {
            // Filtrar solo los números generados (los que tienen digitos_mostrados pero no participante_id)
            const numerosGenerados = response.ganadores.filter((g: any) => 
              g.digitos_mostrados && !g.participante_id
            );
            if (numerosGenerados.length > 0) {
              // Mostrar solo los números generados, uno por cada campo
              ganadoresParaMostrar = numerosGenerados;
              console.log('🔢 Sorteo por dígitos - Mostrando números:', numerosGenerados.map((g: any) => g.digitos_mostrados));
            }
          }
          
          // Iniciar animación para cada ganador/participante mostrado
          // Pasar el estado del sorteo desde la respuesta para verificar correctamente
          this.animarGanadores(ganadoresParaMostrar, response.estado);
        } else {
          console.log('⚠️ No se recibieron ganadores en la respuesta');
          this.isPlaying = false;
          this.detenerAudio();
        }
      },
      error: (error) => {
        console.error('Error al ejecutar sorteo:', error);
        this.isPlaying = false;
        this.detenerAudio();
      }
    });
  }

  reproducirAudio() {
    if (this.audioElement?.nativeElement) {
      this.audioElement.nativeElement.currentTime = 0; // Reiniciar desde el inicio
      this.audioElement.nativeElement.play().catch(error => {
        console.error('Error al reproducir audio:', error);
      });
    }
  }

  detenerAudio() {
    if (this.audioElement?.nativeElement) {
      this.audioElement.nativeElement.pause();
      this.audioElement.nativeElement.currentTime = 0;
    }
  }

  reproducirAudioGanador() {
    if (this.audioGanadorElement?.nativeElement) {
      this.audioGanadorElement.nativeElement.currentTime = 0; // Reiniciar desde el inicio
      this.audioGanadorElement.nativeElement.play().catch(error => {
        console.error('Error al reproducir audio de ganador:', error);
      });
    }
  }

  detenerAudioGanador() {
    if (this.audioGanadorElement?.nativeElement) {
      this.audioGanadorElement.nativeElement.pause();
      this.audioGanadorElement.nativeElement.currentTime = 0;
    }
  }

  cancelarConfeti() {
    // Cancelar cualquier animación de confeti en curso
    if (this.confetiInterval) {
      clearInterval(this.confetiInterval);
      this.confetiInterval = null;
      console.log('🛑 Confeti cancelado');
    }
  }

  dispararConfeti() {
    try {
      // Cancelar cualquier animación de confeti anterior
      this.cancelarConfeti();
      
      console.log('🎉 Disparando confeti (reiniciando animación)...');
      const duration = 15000; // 15 segundos
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };

      function randomInRange(min: number, max: number) {
        return Math.random() * (max - min) + min;
      }

      // Disparo inicial más grande
      confetti({
        ...defaults,
        particleCount: 100,
        origin: { x: 0.5, y: 0.5 }
      });

      this.confetiInterval = setInterval(() => {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          clearInterval(this.confetiInterval);
          this.confetiInterval = null;
          return;
        }

        const particleCount = 50 * (timeLeft / duration);
        
        // Disparar desde diferentes posiciones
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
        });
        confetti({
          ...defaults,
          particleCount,
          origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
        });
      }, 250);
    } catch (error) {
      console.error('Error al disparar confeti:', error);
    }
  }

  animarGanadores(nuevosGanadores: Ganador[], estadoSorteo?: string) {
    // Cancelar cualquier animación de confeti anterior cada vez que se muestre un ganador o participante
    this.cancelarConfeti();
    
    this.mostrandoGanadores = true;
    this.animacionEnCurso = true;
    
    // Si ya hay cuadros mostrados, mantener la cantidad de cuadros
    // Si es la primera vez, establecer la cantidad
    if (this.ganadoresAnimando.length === 0) {
      console.log(`🎲 Primera ejecución - Creando ${nuevosGanadores.length} cuadro(s)`);
    } else {
      console.log(`🔄 Reutilizando cuadros existentes para ${nuevosGanadores.length} nuevo(s) ganador(es)`);
    }
    
    this.ganadorSeleccionado = null;
    this.ganadoresAnimando = nuevosGanadores;
    this.nombresAnimadosHTML = nuevosGanadores.map(() => '');
    
    // Animar todos los ganadores simultáneamente
    let animacionesCompletas = 0;
    
    nuevosGanadores.forEach((ganador, index) => {
      // Obtener el texto a mostrar (nombre o dígitos)
      const textoAMostrar = this.obtenerTextoAMostrar(ganador);
      this.animarNombreHTML(textoAMostrar, index, () => {
        animacionesCompletas++;
        
        if (animacionesCompletas === nuevosGanadores.length) {
          // Todas las animaciones terminaron
          console.log('✅ Animación completada');
          this.animacionEnCurso = false;
          this.isPlaying = false;
          
          // Detener el audio de la ruleta cuando se muestran las personas
          this.detenerAudio();
          
          // Reproducir audio de aplausos/grito cuando aparece el ganador
          // Solo reproducir si es ganador real (no solo participante mostrado)
          const esGanadorReal = nuevosGanadores.some((g: any) => g.es_ganador !== false && g.ganador_id !== null);
          if (esGanadorReal) {
            this.reproducirAudioGanador();
            this.dispararConfeti();
          }
          
          // Agregar a la lista de ganadores registrados solo si son ganadores reales
          // (con la tecla P el participante solo se muestra)
          const ganadoresReales = nuevosGanadores.filter((g: any) => g.es_ganador !== false && g.ganador_id !== null);
          if (ganadoresReales.length > 0) {
            this.ganadores.push(...ganadoresReales);
            // Recargar ganadores para actualizar la lista
            this.cargarGanadores();
          }
          
          // Los ganadores permanecen visibles hasta que se presione Espacio de nuevo
          // No se ocultan automáticamente en ningún modo de juego
          console.log('✅ Ganadores mostrados - Presiona ESPACIO para nueva ejecución o ESC para salir');
          
          // Verificar si se completó el sorteo usando el estado de la respuesta del backend
          // Esperar un momento para que cargarGanadores() termine antes de verificar
          setTimeout(() => {
            // Usar el estado del sorteo desde la respuesta si está disponible
            const estadoFinal = estadoSorteo || (this.sorteo?.estado_sorteo);
            const estaFinalizado = estadoFinal === 'finalizado';
            
            // También verificar si se alcanzó el máximo de ganadores
            const alcanzoMaximo = this.sorteo && 
              this.sorteo.maximo_ganadores !== null && 
              this.sorteo.maximo_ganadores !== undefined &&
              this.totalGanadoresRegistrados >= this.sorteo.maximo_ganadores;
            
            if (estaFinalizado || alcanzoMaximo) {
              console.log('🏁 Sorteo completado - Estado:', estadoFinal, 'Ganadores:', this.totalGanadoresRegistrados, '/', this.sorteo?.maximo_ganadores);
              // Si el sorteo está finalizado, mantener los ganadores visibles
              // No ocultar mostrandoGanadores
            }
          }, 500); // Esperar 500ms para que cargarGanadores() termine
        }
      });
    });
  }

  animarNombreHTML(nombreFinal: string, index: number, callback: () => void) {
    const duracionTotal = 11000; // 11 segundos - Duración de la animación de la ruleta
    const intervaloFrame = 50; // 50ms por frame (20 FPS)
    const framesTotal = duracionTotal / intervaloFrame;
    let frameActual = 0;
    
    const letras = nombreFinal.split('');
    
    const animar = () => {
      if (!this.mostrandoGanadores) {
        // Si se canceló la animación, detener
        return;
      }
      
      frameActual++;
      const progreso = frameActual / framesTotal;
      
      // Calcular cuántas letras ya deberían estar reveladas
      const letrasReveladas = Math.floor(progreso * letras.length);
      
      // Cada palabra va en su propio bloque: si el nombre no cabe, baja de renglón entre palabras, nunca a mitad de una
      let htmlAnimado = '<span class="palabra">';
      for (let i = 0; i < letras.length; i++) {
        const letra = letras[i];
        if (letra === ' ') {
          htmlAnimado += '</span><span class="palabra">';
          continue;
        }
        // Letra ya revelada, o todavía aleatoria
        const letraActual = i < letrasReveladas
          ? letra
          : this.RANDOM_CHARS[Math.floor(Math.random() * this.RANDOM_CHARS.length)];
        htmlAnimado += `<span class="letra">${letraActual}</span>`;
      }
      htmlAnimado += '</span>';

      this.nombresAnimadosHTML[index] = htmlAnimado;
      
      if (frameActual >= framesTotal) {
        // Animación completada - mostrar nombre completo sin animación
        this.nombresAnimadosHTML[index] = this.nombreEnLetras(nombreFinal);
        callback();
      } else {
        requestAnimationFrame(animar);
      }
    };
    
    animar();
  }


  private nombreEnLetras(nombre: string): string {
    return nombre.split(' ')
      .filter(palabra => palabra)
      .map(palabra => `<span class="palabra">${palabra.split('').map(letra => `<span class="letra">${letra}</span>`).join('')}</span>`)
      .join('');
  }

  actualizarEstadoSorteo() {
    if (!this.sorteoId) return;
    
    // Actualizar el estado del sorteo a "finalizado"
    this.sorteosService.actualizarSorteo(this.sorteoId, {
      estado_sorteo: 'finalizado'
    }).subscribe({
      next: () => {
        console.log('✅ Sorteo marcado como finalizado');
        if (this.sorteo) {
          this.sorteo.estado_sorteo = 'finalizado';
        }
      },
      error: (error) => {
        console.error('Error al actualizar estado del sorteo:', error);
      }
    });
  }

  mostrarCursor() {
    document.body.style.cursor = 'auto';
    const bgElement = document.querySelector('.jugar-bg');
    if (bgElement) {
      (bgElement as HTMLElement).style.cursor = 'auto';
    }
  }

  editarSorteo() {
    if (!this.sorteo) return;
    console.log('✏️ Abriendo configuración del sorteo (Tecla E):', this.sorteo.sorteo_id);
    // Mostrar cursor cuando se abre el modal
    this.mostrarCursor();
    this.mostrarModalEdicion = true;
  }

  /**
   * Teclas A y M. Solo con el sorteo activo, sin animación y con un rol que puede editar
   * (el que solo juega no puede cambiarlo: la tecla no hace nada, igual que E).
   */
  private cambiarTipoSorteo(tipo: TipoCriterio): void {
    const sorteo = this.sorteo;
    const ocupado = this.cambiandoTipo || this.cambiandoSorteo || this.isLoading || this.isPlaying || this.animacionEnCurso;
    if (!sorteo || !this.sorteoId || ocupado || this.modoReplay || sorteo.estado_sorteo !== 'activo') return;
    if (!puedeEditarSorteos(this.usuario()?.role)) return;

    if (sorteo.tipo_criterio === tipo) return; // la letra de arriba a la izquierda ya lo indica

    // El manual saca de a un ganador, igual que en la configuración
    const cambios = tipo === 'manual_espontaneo' ? { tipo_criterio: tipo, mostrar_ganadores: 1 } : { tipo_criterio: tipo };
    this.cambiandoTipo = true;
    this.sorteosService.actualizarSorteo(this.sorteoId, cambios).subscribe({
      next: (actualizado) => {
        this.cambiandoTipo = false;
        if (this.sorteo?.sorteo_id !== actualizado.sorteo_id) return; // ya se cambió de sorteo
        this.sorteo = actualizado;
        // Lo que había en pantalla era del otro tipo: se limpia para empezar con las teclas nuevas
        this.mostrandoGanadores = false;
        this.ganadoresAnimando = [];
        this.nombresAnimadosHTML = [];
        this.participanteActual = null;
        this.ganadorSeleccionado = null;
      },
      error: (error) => {
        this.cambiandoTipo = false;
        this.modalService.showError(error?.error?.detail || 'No se pudo cambiar el tipo de sorteo.');
      },
    });
  }

  cerrarModalEdicion() {
    this.mostrarModalEdicion = false;
  }

  onSorteoActualizado(sorteoActualizado: any) {
    console.log('✅ Sorteo actualizado:', sorteoActualizado);
    // Recargar el sorteo para obtener los cambios
    this.cargarSorteo();
    this.modalService.showSuccess('Sorteo actualizado exitosamente. Los cambios ya están aplicados.');
  }

  volver() {
    // Restaurar cursor antes de navegar
    document.body.style.cursor = 'auto';
    this.router.navigate(['/ejecutar-sorteo']);
  }

  // ============== CAMBIO DE SORTEO ==============

  // Teclas del campo (también en la vista manager): números y edición se quedan aquí;
  // A + Enter lleva a la vista manager; ESPACIO, ESC, P, G, E, M, O, V, L siguen llegando al juego
  onTeclaSelector(event: KeyboardEvent, input: HTMLInputElement): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      if (input.value.trim().toLowerCase() === 'a') {
        this.irAVistaManager(input);
      } else {
        this.cambiarSorteo(input);
      }
      return;
    }

    // La A se escribe en el campo como los números (aquí no cambia el tipo de sorteo)
    const teclasEdicion = ['Backspace', 'Delete', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (/^[0-9aA]$/.test(event.key) || teclasEdicion.includes(event.key)) {
      event.stopPropagation();
    } else if (event.key.length === 1) {
      // No escribir letras ni espacios en el campo
      event.preventDefault();
    }
  }

  ocultarSelector(input: HTMLInputElement): void {
    input.value = '';
    input.blur();
  }

  // Deja la pantalla sin sorteo, como al entrar con "Vista manager". El campo sigue listo para escribir otro número
  private irAVistaManager(input: HTMLInputElement): void {
    const ocupado = this.cambiandoSorteo || this.borrandoGanador || this.isPlaying ||
      this.animacionEnCurso || this.mostrarModalEdicion;
    if (ocupado) {
      input.select();
      return;
    }
    input.value = '';
    if (!this.sorteoId) return;

    this.cambioSorteoSub?.unsubscribe();
    this.detenerAudio();
    this.detenerAudioGanador();
    this.cancelarConfeti();

    this.mostrandoGanadores = false;
    this.ganadoresAnimando = [];
    this.nombresAnimadosHTML = [];
    this.participanteActual = null;
    this.ganadorSeleccionado = null;
    this.ganadorPorBorrar = null;
    this.modoReplay = false;
    this.replayIndex = 0;
    this.isLoading = false;

    this.sorteoId = null;
    this.sorteo = null;
    this.ganadores = [];
    this.location.replaceState('/jugar-sorteo');
  }

  // Carga el otro sorteo en segundo plano y lo reemplaza de una sola vez, sin loader ni navegación.
  // Si el número no existe, la pantalla se queda igual y el número queda seleccionado en el campo.
  private cambiarSorteo(input: HTMLInputElement): void {
    const numero = Number(input.value);
    const ocupado = this.cambiandoSorteo || this.borrandoGanador || this.isLoading || this.isPlaying ||
      this.animacionEnCurso || this.mostrarModalEdicion;

    if (!numero || ocupado) {
      input.select();
      return;
    }

    this.ganadorPorBorrar = null;
    this.cambiandoSorteo = true;
    this.cambioSorteoSub = this.sorteosService.listarSorteos().pipe(
      switchMap(({ sorteos }) => {
        // Primero el activo con ese número; si no hay, el finalizado más reciente (la lista viene por fecha)
        const conNumero = sorteos.filter(s => s.numero_evento === numero);
        const sorteo = conNumero.find(s => s.estado_sorteo === 'activo')
          || conNumero.find(s => s.estado_sorteo === 'finalizado');

        if (!sorteo) {
          return throwError(() => new Error(`No hay un sorteo con el número ${numero}`));
        }
        return this.sorteosService.obtenerGanadoresSorteo(sorteo.sorteo_id).pipe(
          map(ganadores => ({ sorteo, ganadores }))
        );
      })
    ).subscribe({
      next: ({ sorteo, ganadores }) => {
        // Ya está en ese sorteo: no tocar lo que se ve en pantalla
        if (sorteo.sorteo_id === this.sorteoId) {
          this.cambiandoSorteo = false;
          input.value = '';
          return;
        }

        this.detenerAudio();
        this.detenerAudioGanador();
        this.cancelarConfeti();

        this.mostrandoGanadores = false;
        this.ganadoresAnimando = [];
        this.nombresAnimadosHTML = [];
        this.participanteActual = null;
        this.modoReplay = false;
        this.replayIndex = 0;

        this.sorteoId = sorteo.sorteo_id;
        this.sorteo = sorteo;
        this.ganadores = ganadores.ganadores || [];
        this.cambiandoSorteo = false;
        input.value = '';

        // Actualizar la URL sin navegar, para que al recargar siga en este sorteo
        this.location.replaceState(`/jugar-sorteo/${sorteo.sorteo_id}`);
      },
      error: (error) => {
        console.error('No se pudo cambiar de sorteo:', error);
        this.cambiandoSorteo = false;
        input.select();
      }
    });
  }

  // ============== PENDIENTES POR APROBAR O PAGAR (TECLA L) ==============

  premio(nombre: string): string {
    return formatoPremio(nombre);
  }

  private abrirPendientes(): void {
    this.listaPendientesAbierta = true;
    this.cargarPendientes();
  }

  private cerrarPendientes(): void {
    this.pendientesSub?.unsubscribe();
    this.detenerCreditos();
    this.listaPendientesAbierta = false;
    this.cargandoPendientes = false;
    this.pendientes = [];
    if (this.desdePendientes) {
      document.body.style.cursor = 'auto';
      this.router.navigate(['/pendientes']);
    }
  }

  // Todos los sorteos, sin aprobar o aprobados y sin pagar: lo mismo que el módulo Pendientes.
  // Se consulta cada vez: así se ve el estado actual, aunque alguien haya aprobado o pagado desde otro computador
  private cargarPendientes(): void {
    this.pendientesSub?.unsubscribe();
    this.cargandoPendientes = true;
    this.detenerCreditos();
    this.pendientesSub = this.sorteosService.listarPendientes().subscribe({
      next: (pendientes) => {
        this.cargandoPendientes = false;
        this.pendientes = pendientes; // del primero al último que salió
        setTimeout(() => this.iniciarCreditos()); // después de pintar la tabla
      },
      error: (error) => {
        this.cargandoPendientes = false;
        this.modalService.showError(error?.error?.detail || 'No se pudo cargar la lista de ganadores.');
      }
    });
  }

  // Rueda del mouse sobre la lista: se mueve a mano y la bajada automática espera
  onRuedaCreditos(): void {
    this.creditosPausaHasta = performance.now() + this.CREDITOS_PAUSA_MANUAL;
    this.creditosVolverArriba = false;
  }

  // Si la lista cabe, se queda quieta. Si no, baja del primero al último y vuelve a empezar.
  // Fuera de Angular: cada cuadro solo mueve el scroll, no hace falta revisar la pantalla
  private iniciarCreditos(): void {
    this.detenerCreditos();
    const ventana = this.creditosVentana?.nativeElement;
    if (!ventana) return;
    ventana.scrollTop = 0;
    this.creditosPosicion = 0;
    this.creditosVolverArriba = false;
    let anterior = performance.now();
    this.creditosPausaHasta = anterior + this.CREDITOS_PAUSA_INICIO;

    const paso = (ahora: number) => {
      const segundos = (ahora - anterior) / 1000;
      anterior = ahora;
      const maximo = ventana.scrollHeight - ventana.clientHeight;

      if (maximo > 0) {
        if (ahora < this.creditosPausaHasta) {
          this.creditosPosicion = ventana.scrollTop; // respeta lo que se movió con la rueda
        } else if (this.creditosVolverArriba) {
          ventana.scrollTop = 0;
          this.creditosPosicion = 0;
          this.creditosVolverArriba = false;
          this.creditosPausaHasta = ahora + this.CREDITOS_PAUSA_INICIO;
        } else {
          this.creditosPosicion = Math.min(maximo, this.creditosPosicion + segundos * this.CREDITOS_PIXELES_POR_SEGUNDO);
          ventana.scrollTop = this.creditosPosicion;
          if (this.creditosPosicion >= maximo) {
            this.creditosVolverArriba = true;
            this.creditosPausaHasta = ahora + this.CREDITOS_PAUSA_FINAL;
          }
        }
      }
      this.creditosFrame = requestAnimationFrame(paso);
    };
    this.zona.runOutsideAngular(() => (this.creditosFrame = requestAnimationFrame(paso)));
  }

  private detenerCreditos(): void {
    if (this.creditosFrame !== null) cancelAnimationFrame(this.creditosFrame);
    this.creditosFrame = null;
  }

  // ============== RECORRER Y BORRAR GANADORES ==============

  // Ganadores del primero al último que salió, sin repetidos
  private get ganadoresEnOrden(): Ganador[] {
    const porId = new Map<number, Ganador>();
    this.ganadores.forEach(g => {
      if (g.ganador_id) porId.set(g.ganador_id, g);
    });
    return [...porId.values()].sort((a, b) => a.ganador_id! - b.ganador_id!);
  }

  // Contador en pantalla: el ganador nuevo se suma cuando termina de revelarse su nombre, no antes
  get ganadoresRevelados(): number {
    const enOrden = this.ganadoresEnOrden;
    if (!this.animacionEnCurso || this.modoReplay) return enOrden.length;
    const animando = new Set(this.ganadoresAnimando.map(g => g.ganador_id));
    return enOrden.filter(g => !animando.has(g.ganador_id)).length;
  }

  // Muestra un ganador ya registrado, sin animación, audio ni confeti
  private navegarGanadores(paso: 1 | -1): void {
    const lista = this.ganadoresEnOrden;
    if (lista.length === 0) return;

    const visibles = this.mostrandoGanadores
      ? this.ganadoresAnimando
          .map(v => lista.findIndex(g => g.ganador_id === v.ganador_id))
          .filter(i => i >= 0)
      : [];

    let indice: number;
    if (visibles.length === 0) {
      // No hay un ganador en pantalla: empezar por el último que salió
      indice = lista.length - 1;
    } else if (visibles.length > 1) {
      // Hay varios en pantalla: entrar al grupo para verlos uno por uno
      indice = paso === 1 ? Math.min(...visibles) : Math.max(...visibles);
    } else {
      indice = visibles[0] + paso;
      if (indice < 0 || indice >= lista.length) return;
    }

    this.detenerAudio();
    this.detenerAudioGanador();
    this.cancelarConfeti();
    this.participanteActual = null;
    this.ganadorSeleccionado = null;
    this.ganadoresAnimando = [lista[indice]];
    this.nombresAnimadosHTML = [this.nombreEnLetras(lista[indice].nombre_completo)];
    this.mostrandoGanadores = true;
  }

  // Con varios en pantalla se parte del primero: abajo elige el segundo y arriba el primero
  private seleccionarEnPantalla(paso: 1 | -1): void {
    if (!this.mostrandoGanadores || !this.sonMultiplesGanadores) return;

    const ids = this.ganadoresAnimando.flatMap(g => g.ganador_id ? [g.ganador_id] : []);
    if (ids.length === 0) return;

    const actual = Math.max(ids.findIndex(id => id === this.ganadorSeleccionado), 0);
    this.ganadorSeleccionado = ids[Math.min(Math.max(actual + paso, 0), ids.length - 1)];
  }

  // Con varios en pantalla hay que elegir uno antes, para que no haya duda de a quién se borra
  private marcarGanadorPorBorrar(): void {
    if (!this.mostrandoGanadores) return;
    this.ganadorPorBorrar = this.esUnSoloGanador
      ? this.ganadoresAnimando[0].ganador_id ?? null
      : this.ganadorSeleccionado;
  }

  private borrarGanadorMarcado(): void {
    const ganadorId = this.ganadorPorBorrar;
    const sorteoId = this.sorteoId;
    if (ganadorId === null || !sorteoId) return;

    this.borrandoGanador = true;
    this.sorteosService.eliminarGanadorSorteo(sorteoId, ganadorId).subscribe({
      next: (respuesta) => {
        // En replay, no saltarse un ganador al correrse la lista
        const posicion = this.ganadoresEnOrden.findIndex(g => g.ganador_id === ganadorId);
        if (posicion >= 0 && posicion < this.replayIndex) this.replayIndex--;

        this.ganadores = this.ganadores.filter(g => g.ganador_id !== ganadorId);
        if (this.sorteo) this.sorteo.estado_sorteo = respuesta.estado_sorteo;

        this.detenerAudioGanador();
        this.cancelarConfeti();
        // Quitar solo a esa persona; si había más en pantalla, siguen ahí
        const enPantalla = this.ganadoresAnimando.findIndex(g => g.ganador_id === ganadorId);
        this.ganadoresAnimando = this.ganadoresAnimando.filter((_, i) => i !== enPantalla);
        this.nombresAnimadosHTML = this.nombresAnimadosHTML.filter((_, i) => i !== enPantalla);
        this.mostrandoGanadores = this.ganadoresAnimando.length > 0;
        this.ganadorSeleccionado = null;
        this.ganadorPorBorrar = null;
        this.borrandoGanador = false;
      },
      error: (error) => {
        // Sin mensajes en pantalla: el nombre vuelve a verse normal
        console.error('No se pudo borrar el ganador:', error);
        this.ganadorPorBorrar = null;
        this.borrandoGanador = false;
      }
    });
  }

  // ============== MODO REPLAY ==============
  
  // Mostrar el siguiente ganador en modo replay
  mostrarSiguienteGanadorReplay(): void {
    if (this.replayIndex >= this.ganadores.length) {
      console.log('🏁 Replay completado');
      return;
    }

    // Determinar cuántos ganadores mostrar a la vez (según mostrar_ganadores del sorteo)
    const cantidadAMostrar = Math.min(
      this.sorteo?.mostrar_ganadores || 1,
      this.ganadores.length - this.replayIndex
    );

    // Obtener los ganadores a mostrar, del primero al último que salió
    const ganadoresAMostrar = this.ganadoresEnOrden.slice(
      this.replayIndex, 
      this.replayIndex + cantidadAMostrar
    );

    console.log(`🎬 Replay: Mostrando ganadores ${this.replayIndex + 1} a ${this.replayIndex + cantidadAMostrar}`);

    // Reproducir audio de la ruleta
    this.reproducirAudio();

    // Animar los ganadores (reutilizar la lógica existente)
    this.animarGanadoresReplay(ganadoresAMostrar);

    // Avanzar el índice
    this.replayIndex += cantidadAMostrar;
  }

  // Animar ganadores en modo replay (similar a animarGanadores pero sin lógica de sorteo)
  animarGanadoresReplay(ganadoresParaMostrar: Ganador[]): void {
    // Cancelar cualquier animación de confeti anterior
    this.cancelarConfeti();
    
    this.mostrandoGanadores = true;
    this.animacionEnCurso = true;
    this.ganadorSeleccionado = null;
    this.ganadoresAnimando = ganadoresParaMostrar;
    this.nombresAnimadosHTML = ganadoresParaMostrar.map(() => '');

    let animacionesCompletas = 0;

    ganadoresParaMostrar.forEach((ganador, index) => {
      const textoAMostrar = this.obtenerTextoAMostrar(ganador);
      this.animarNombreHTML(textoAMostrar, index, () => {
        animacionesCompletas++;

        if (animacionesCompletas === ganadoresParaMostrar.length) {
          console.log('✅ Animación replay completada');
          this.animacionEnCurso = false;
          this.detenerAudio();
          this.reproducirAudioGanador();
          this.dispararConfeti();

          // Mensaje según si hay más ganadores
          if (this.replayIndex < this.ganadores.length) {
            console.log('📢 Presiona ESPACIO para ver el siguiente ganador');
          } else {
            console.log('🏁 Todos los ganadores mostrados - Presiona ESC para salir');
          }
        }
      });
    });
  }

  // ============== MODO MANUAL ESPONTÁNEO ==============
  
  mostrarParticipanteManual(): void {
    if (!this.sorteoId || !this.puedeJugar) {
      return;
    }

    this.isPlaying = true;
    this.detenerAudioGanador();
    this.reproducirAudio();

    this.sorteosService.mostrarParticipanteManual(this.sorteoId).subscribe({
      next: async (participante) => {
        console.log('👤 Participante mostrado (sin ganador):', participante);
        this.participanteActual = participante;
        
        // Mostrar el participante con animación
        const participanteParaMostrar = [{
          participante_id: participante.participante_id,
          cedula: participante.cedula,
          nombre_completo: participante.nombre_completo,
          es_ganador: false
        }];
        
        this.animarGanadores(participanteParaMostrar, this.sorteo?.estado_sorteo);
      },
      error: (error) => {
        console.error('Error al mostrar participante:', error);
        this.isPlaying = false;
        this.detenerAudio();
      }
    });
  }

  marcarGanadorManual(): void {
    if (!this.sorteoId || !this.puedeJugar) {
      return;
    }

    this.isPlaying = true;
    this.detenerAudioGanador();
    this.reproducirAudio();

    this.sorteosService.marcarGanadorManual(this.sorteoId).subscribe({
      next: async (ganador) => {
        console.log('✅ Ganador seleccionado aleatoriamente:', ganador);
        
        // Actualizar el sorteo y ganadores
        this.cargarSorteo();
        await this.cargarGanadores();
        
        // Mostrar el ganador con animación
        const ganadorParaMostrar = [{
          participante_id: ganador.participante_id,
          cedula: ganador.cedula,
          nombre_completo: ganador.nombre_completo,
          es_ganador: true,
          ganador_id: ganador.ganador_id
        }];
        
        this.animarGanadores(ganadorParaMostrar, ganador.sorteo_estado);
        
        // Disparar confeti inmediatamente para ganador manual
        // (el confeti también se disparará en animarGanadores, pero lo hacemos aquí también para asegurar)
        
        // Si el sorteo se finalizó, actualizar estado
        if (ganador.sorteo_estado === 'finalizado') {
          this.sorteo!.estado_sorteo = 'finalizado';
        }
      },
      error: (error) => {
        console.error('Error al seleccionar ganador:', error);
        this.isPlaying = false;
        this.detenerAudio();
      }
    });
  }
}


