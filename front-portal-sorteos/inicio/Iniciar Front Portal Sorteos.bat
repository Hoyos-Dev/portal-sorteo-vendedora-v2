@echo off
setlocal EnableDelayedExpansion
title Portal Sorteos - Frontend (Angular)

rem ============================================================
rem  CONFIGURACION
rem ============================================================
rem Este archivo esta en front-portal-sorteos\inicio
for %%D in ("%~dp0..") do set "FRONT=%%~fD"
rem Sin parametro: solo este computador. Con "servidor": tambien los demas de la red
set "MODO=LOCAL"
set "PUERTO_FRONT=4200"
set "PUERTO_API=8000"
set "COMANDO=portal"
set "ACCESO_API=Iniciar API Portal Sorteos"
set "IP=localhost"
if /i not "%~1"=="servidor" goto :modo_listo
set "MODO=SERVIDOR"
set "PUERTO_FRONT=4201"
set "PUERTO_API=8001"
set "COMANDO=servidor"
set "ACCESO_API=Iniciar API Portal Sorteos - Servidor"
set "IP=%COMPUTERNAME%"
for /f "delims=" %%I in ('powershell -NoProfile -Command "try { (New-Object Net.Sockets.UdpClient 10.255.255.255,9).Client.LocalEndPoint.Address.IPAddressToString } catch { }"') do set "IP=%%I"
title Portal Sorteos - Frontend (SERVIDOR)
:modo_listo

echo ============================================================
echo   PORTAL DE SORTEOS - INICIANDO FRONTEND - MODO %MODO%
echo ============================================================
echo.

rem ------------------------------------------------------------
echo [1/5] Verificando carpeta del frontend...
if not exist "%FRONT%\package.json" (
    set "MSG=No se encontro el frontend en: %FRONT%"
    goto :fallo
)
cd /d "%FRONT%"
echo       OK - %FRONT%

rem ------------------------------------------------------------
echo [2/5] Verificando Node.js...
set "NODE="
for /f "delims=" %%N in ('where node 2^>nul') do if not defined NODE set "NODE=%%N"
if not defined NODE if exist "C:\Program Files\nodejs\node.exe" set "NODE=C:\Program Files\nodejs\node.exe"
if not defined NODE (
    set "MSG=No se encontro Node.js. Instala Node.js 22 y vuelve a intentar."
    goto :fallo
)
for %%D in ("%NODE%") do set "NODEDIR=%%~dpD"
set "PATH=%NODEDIR%;%PATH%"
set "NPM=%NODEDIR%npm.cmd"
if not exist "%NPM%" (
    set "MSG=Se encontro Node pero no npm en %NODEDIR%"
    goto :fallo
)
for /f "delims=" %%V in ('node -p "parseInt(process.versions.node)"') do set "NODEMAJOR=%%V"
for /f "delims=" %%V in ('node -v') do set "NODEVER=%%V"
if not "%NODEMAJOR%"=="20" if not "%NODEMAJOR%"=="22" if not "%NODEMAJOR%"=="24" (
    set "MSG=Node %NODEVER% no es compatible con Angular 21. Se necesita Node 20.19, 22.12 o 24."
    goto :fallo
)
echo       OK - Node %NODEVER%

rem ------------------------------------------------------------
echo [3/5] Verificando dependencias (node_modules)...
if not exist "node_modules\@angular\cli\bin\ng.js" (
    echo       Faltan dependencias, instalando con npm ci ^(puede tardar unos minutos^)...
    call "%NPM%" ci
    if not exist "node_modules\@angular\cli\bin\ng.js" (
        echo       npm ci fallo, intentando npm install...
        call "%NPM%" install
    )
    if not exist "node_modules\@angular\cli\bin\ng.js" (
        set "MSG=No se pudieron instalar las dependencias. Revisa la conexion a internet."
        goto :fallo
    )
)
echo       OK - Dependencias instaladas

rem ------------------------------------------------------------
echo [4/5] Verificando que el puerto %PUERTO_FRONT% este libre...
call :puerto_en_uso %PUERTO_FRONT%
if not errorlevel 1 (
    set "MSG=El puerto %PUERTO_FRONT% ya esta en uso. Probablemente el front ya esta corriendo en otra ventana."
    goto :fallo
)
echo       OK - Puerto libre

rem ------------------------------------------------------------
echo [5/5] Verificando que la API este encendida...
powershell -NoProfile -Command "try { Invoke-WebRequest http://127.0.0.1:%PUERTO_API%/health -UseBasicParsing -TimeoutSec 5 | Out-Null; exit 0 } catch { exit 1 }"
if errorlevel 1 (
    echo       AVISO - La API no responde en el puerto %PUERTO_API%.
    echo               El portal abrira, pero no podras iniciar sesion hasta
    echo               que ejecutes "%ACCESO_API%".
) else (
    echo       OK - API respondiendo en http://%IP%:%PUERTO_API%
)

echo.
echo ============================================================
echo   TODO LISTO - Levantando el frontend
echo   Portal: http://%IP%:%PUERTO_FRONT%
echo   El navegador se abrira solo cuando termine de compilar.
echo   Para detenerlo: cierra esta ventana o presiona Ctrl+C
echo ============================================================
echo.
rem Version optimizada: abre las pantallas y el juego mas rapido que "npm start"
call "%NPM%" run %COMANDO% -- --open
echo.
echo El frontend se detuvo.
pause
exit /b 0

rem ============================================================
rem  FUNCIONES
rem ============================================================
:fallo
echo.
echo ************************************************************
echo   ERROR: !MSG!
echo ************************************************************
echo.
pause
exit /b 1

:puerto_en_uso
rem Devuelve 0 si hay algo escuchando en el puerto %1, 1 si esta libre
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort %1 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
exit /b %errorlevel%
