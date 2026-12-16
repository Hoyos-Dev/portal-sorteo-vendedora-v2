# Portal de Sorteos Gane

Crea sorteos, los juega en pantalla, y aprueba y paga los premios. Corre en este computador, solo para él o como servidor de la red.

| Carpeta | Contenido | Guía |
|---|---|---|
| `backend-portal-sorteos` | API (FastAPI) y scripts de la base de datos | [README](backend-portal-sorteos/README.md) |
| `front-portal-sorteos` | Pantallas (Angular, PrimeNG y Tailwind) | [README](front-portal-sorteos/README.md) |
| `respaldos-bd` | Copias de seguridad. Tienen datos personales: no se publican | |

## Primera vez en un computador

1. Instalar Python 3.10 o mayor (en python.org, marcar *Add python.exe to PATH*), Node.js 22 LTS y XAMPP en `C:\xampp`.
2. Doble clic en `Instalar API Portal Sorteos.bat`: busca Python, crea el entorno virtual, descarga las librerías y las verifica.
3. Doble clic en `Instalar Front Portal Sorteos.bat`: descarga las dependencias con npm y verifica Angular.

Se pueden volver a ejecutar si algo quedó mal. Necesitan internet y que el portal esté apagado.

Si Windows no deja abrir un `.bat` ("Windows protegió su PC"), es porque la carpeta llegó descargada en un .zip: clic derecho en el .zip, *Propiedades*, marcar *Desbloquear* y volver a descomprimir. Si el bloqueo es del antivirus o de una política de la empresa, lo debe autorizar soporte.

## Abrir el portal

1. Doble clic en `Iniciar API Portal Sorteos.bat`. Enciende MySQL si está apagado y prepara lo que falte.
2. Doble clic en `Iniciar Front Portal Sorteos.bat`.
3. Entrar a `http://localhost:4200`.

Para apagarlo: `Detener Front Portal Sorteos.bat` y `Detener API Portal Sorteos.bat` (en modo servidor, los `- Servidor.bat`). Cierran su ventana. Al apagar la API, si la del otro modo tampoco está encendida, también se apagan MySQL y el panel de XAMPP.

## Que entren otros computadores (modo servidor)

| | Solo este computador | Servidor |
|---|---|---|
| Accesos | `Iniciar ... Portal Sorteos.bat` | `Iniciar ... Portal Sorteos - Servidor.bat` |
| Apagar | `Detener ... Portal Sorteos.bat` | `Detener ... Portal Sorteos - Servidor.bat` |
| Portal | `http://localhost:4200` | `http://IP-DEL-SERVIDOR:4201` |
| API | 8000 | 8001 |

La ventana muestra la dirección con la IP. El firewall de Windows debe permitir la entrada a los puertos 4201 y 8001.
Los dos modos usan la misma base de datos y pueden estar abiertos a la vez.

## Requisitos

- Python 3.10 o superior
- Node.js 20.19, 22.12 o 24
- XAMPP en `C:\xampp` (MariaDB 10.4)

## Si algo falla

| Síntoma | Qué hacer |
|---|---|
| "No se pudo conectar con el servidor" | Iniciar la API |
| "No hay conexión con la base de datos" | Encender MySQL en XAMPP |
| El puerto 8000, 4200, 8001 o 4201 está en uso | El portal ya está abierto en otra ventana |
| Error inesperado | Revisar `backend-portal-sorteos/logs/portal.log` |
