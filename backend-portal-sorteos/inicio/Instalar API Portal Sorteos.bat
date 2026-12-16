@echo off
setlocal EnableDelayedExpansion
title Portal Sorteos - Instalar API (primera vez)

rem ============================================================
rem  Prepara la API en un computador nuevo: busca Python, crea el
rem  entorno virtual, descarga las librerias, las verifica y crea
rem  el .env si falta. Se puede ejecutar de nuevo sin problema.
rem ============================================================
rem Este archivo esta en backend-portal-sorteos\inicio
for %%D in ("%~dp0..") do set "BACK=%%~fD"
set "XAMPP=C:\xampp"

echo ============================================================
echo   PORTAL DE SORTEOS - INSTALAR API (PRIMERA VEZ)
echo ============================================================
echo.

rem ------------------------------------------------------------
echo [1/6] Verificando carpeta del backend...
if not exist "%BACK%\app\main.py" (
    set "MSG=No se encontro el backend en: %BACK%"
    goto :fallo
)
cd /d "%BACK%"
echo       OK - %BACK%

rem ------------------------------------------------------------
echo [2/6] Verificando que la API no este encendida...
call :puerto_en_uso 8000
if not errorlevel 1 (
    set "MSG=La API esta encendida en el puerto 8000. Apaguela con Detener API Portal Sorteos.bat y ejecute de nuevo."
    goto :fallo
)
call :puerto_en_uso 8001
if not errorlevel 1 (
    set "MSG=La API esta encendida en el puerto 8001. Apaguela con Detener API Portal Sorteos - Servidor.bat y ejecute de nuevo."
    goto :fallo
)
echo       OK - Apagada

rem ------------------------------------------------------------
echo [3/6] Buscando Python 3.10 o mayor...
call :buscar_python
if not defined PYBASE (
    set "MSG=No se encontro Python 3.10 o mayor. Instalelo desde python.org, marcando la casilla Add python.exe to PATH, y ejecute de nuevo."
    goto :fallo
)
for /f "delims=" %%V in ('"!PYBASE!" --version') do echo       OK - %%V en !PYBASE!

rem ------------------------------------------------------------
echo [4/6] Preparando el entorno virtual (venv)...
if exist "venv\Scripts\python.exe" (
    "venv\Scripts\python.exe" -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" >nul 2>&1
    if errorlevel 1 (
        echo       El venv que hay no sirve en este computador ^(viene de otro equipo^), se crea de nuevo...
        rmdir /s /q "venv"
    )
)
if not exist "venv\Scripts\python.exe" (
    echo       Creando el entorno virtual...
    "!PYBASE!" -m venv venv
    if not exist "venv\Scripts\python.exe" (
        set "MSG=No se pudo crear el entorno virtual."
        goto :fallo
    )
)
set "PY=%BACK%\venv\Scripts\python.exe"
for /f "delims=" %%V in ('"%PY%" --version') do echo       OK - venv con %%V

rem ------------------------------------------------------------
echo [5/6] Descargando e instalando librerias (puede tardar unos minutos)...
"%PY%" -m pip install --upgrade pip >nul 2>&1
"%PY%" -m pip install -r requirements.txt
if errorlevel 1 (
    set "MSG=No se pudieron descargar las librerias. Revise la conexion a internet o el proxy de la red."
    goto :fallo
)
echo       Verificando librerias...
call :revisar_librerias
if errorlevel 1 (
    set "MSG=Las librerias se descargaron pero no cargan. Borre la carpeta venv y ejecute de nuevo."
    goto :fallo
)
echo       OK - Librerias instaladas y verificadas

rem ------------------------------------------------------------
echo [6/6] Verificando configuracion y XAMPP...
if not exist ".env" (
    "%PY%" crear_env.py
    if not exist ".env" (
        set "MSG=No se pudo crear el archivo .env"
        goto :fallo
    )
) else (
    echo       OK - El archivo .env ya existe
)
if exist "%XAMPP%\mysql\bin\mysql.exe" (
    echo       OK - XAMPP encontrado en %XAMPP%
) else (
    echo       AVISO - No se encontro XAMPP en %XAMPP%.
    echo               Instale XAMPP en esa carpeta antes de iniciar la API.
)

echo.
echo ============================================================
echo   INSTALACION TERMINADA
echo   Ahora ejecute "Iniciar API Portal Sorteos.bat".
echo   La primera vez crea la base de datos sola.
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

:buscar_python
rem Prueba, en orden: el lanzador py, el python del PATH y las carpetas de instalacion de siempre
set "PYBASE="
for /f "delims=" %%P in ('py -3 -c "import sys; print(sys.executable)" 2^>nul') do call :probar_python "%%P"
if defined PYBASE exit /b 0
for /f "delims=" %%P in ('where python 2^>nul') do call :probar_python "%%P"
if defined PYBASE exit /b 0
for /d %%D in ("%LOCALAPPDATA%\Programs\Python\Python3*" "%ProgramFiles%\Python3*" "C:\Python3*") do call :probar_python "%%D\python.exe"
exit /b 0

:probar_python
rem El python.exe de WindowsApps solo abre la Tienda de Microsoft: no sirve
if defined PYBASE exit /b 0
if not exist "%~1" exit /b 0
echo "%~1" | "%SystemRoot%\System32\findstr.exe" /i "WindowsApps" >nul && exit /b 0
"%~1" -c "import sys; sys.exit(0 if sys.version_info >= (3,10) else 1)" >nul 2>&1
if not errorlevel 1 set "PYBASE=%~1"
exit /b 0

:revisar_librerias
"%PY%" -c "import fastapi, uvicorn, multipart, aiomysql, pymysql, jose, bcrypt, pydantic_settings, polars, fastexcel, xlsxwriter" >nul 2>&1
exit /b %errorlevel%

:puerto_en_uso
rem Devuelve 0 si hay algo escuchando en el puerto %1, 1 si esta libre
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort %1 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
exit /b %errorlevel%
