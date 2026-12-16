@echo off
setlocal EnableDelayedExpansion
title Portal Sorteos - Instalar Frontend (primera vez)

rem ============================================================
rem  Prepara el front en un computador nuevo: verifica Node.js,
rem  descarga las dependencias con npm y las verifica.
rem  Se puede ejecutar de nuevo: deja node_modules limpio.
rem ============================================================
rem Este archivo esta en front-portal-sorteos\inicio
for %%D in ("%~dp0..") do set "FRONT=%%~fD"

echo ============================================================
echo   PORTAL DE SORTEOS - INSTALAR FRONTEND (PRIMERA VEZ)
echo ============================================================
echo.

rem ------------------------------------------------------------
echo [1/4] Verificando carpeta del frontend...
if not exist "%FRONT%\package.json" (
    set "MSG=No se encontro el frontend en: %FRONT%"
    goto :fallo
)
cd /d "%FRONT%"
echo       OK - %FRONT%

rem ------------------------------------------------------------
echo [2/4] Verificando que el front no este encendido...
call :puerto_en_uso 4200
if not errorlevel 1 (
    set "MSG=El front esta encendido en el puerto 4200. Apaguelo con Detener Front Portal Sorteos.bat y ejecute de nuevo."
    goto :fallo
)
call :puerto_en_uso 4201
if not errorlevel 1 (
    set "MSG=El front esta encendido en el puerto 4201. Apaguelo con Detener Front Portal Sorteos - Servidor.bat y ejecute de nuevo."
    goto :fallo
)
echo       OK - Apagado

rem ------------------------------------------------------------
echo [3/4] Verificando Node.js...
set "NODE="
for /f "delims=" %%N in ('where node 2^>nul') do if not defined NODE set "NODE=%%N"
if not defined NODE if exist "C:\Program Files\nodejs\node.exe" set "NODE=C:\Program Files\nodejs\node.exe"
if not defined NODE (
    set "MSG=No se encontro Node.js. Instale Node.js 22 LTS desde nodejs.org y ejecute de nuevo."
    goto :fallo
)
for %%D in ("%NODE%") do set "NODEDIR=%%~dpD"
set "PATH=%NODEDIR%;%PATH%"
set "NPM=%NODEDIR%npm.cmd"
if not exist "%NPM%" (
    set "MSG=Se encontro Node pero no npm en %NODEDIR%. Reinstale Node.js."
    goto :fallo
)
for /f "delims=" %%V in ('node -p "parseInt(process.versions.node)"') do set "NODEMAJOR=%%V"
for /f "delims=" %%V in ('node -v') do set "NODEVER=%%V"
if not "%NODEMAJOR%"=="20" if not "%NODEMAJOR%"=="22" if not "%NODEMAJOR%"=="24" (
    set "MSG=Node %NODEVER% no es compatible con Angular 21. Instale Node.js 22 LTS desde nodejs.org."
    goto :fallo
)
for /f "delims=" %%V in ('call "%NPM%" -v') do set "NPMVER=%%V"
echo       OK - Node %NODEVER% y npm %NPMVER%

rem ------------------------------------------------------------
echo [4/4] Descargando dependencias con npm (puede tardar varios minutos)...
call "%NPM%" ci
if not exist "node_modules\@angular\cli\bin\ng.js" (
    echo       npm ci fallo, intentando npm install...
    call "%NPM%" install
)
if not exist "node_modules\@angular\cli\bin\ng.js" (
    set "MSG=No se pudieron descargar las dependencias. Revise la conexion a internet o el proxy de la red."
    goto :fallo
)
echo       Verificando Angular...
call node "node_modules\@angular\cli\bin\ng.js" version >nul 2>&1
if errorlevel 1 (
    set "MSG=Las dependencias se descargaron pero Angular no arranca. Borre la carpeta node_modules y ejecute de nuevo."
    goto :fallo
)
echo       OK - Dependencias instaladas y verificadas

echo.
echo ============================================================
echo   INSTALACION TERMINADA
echo   Ahora ejecute "Iniciar Front Portal Sorteos.bat".
echo ============================================================
echo.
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
