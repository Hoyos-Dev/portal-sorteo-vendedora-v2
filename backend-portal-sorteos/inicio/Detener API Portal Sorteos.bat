@echo off
setlocal
title Portal Sorteos - Detener API

rem ============================================================
rem  Apaga la API. Si la del otro modo tambien esta apagada,
rem  apaga MySQL y cierra el panel de XAMPP.
rem ============================================================
for %%D in ("%~dp0..") do set "BACK=%%~fD"
set "XAMPP=C:\xampp"
rem Sin parametro: el modo local. Con "servidor": el de la red
set "MODO=LOCAL"
set "PUERTO=8000"
set "OTRO_MODO=SERVIDOR"
set "OTRO_PUERTO=8001"
if /i not "%~1"=="servidor" goto :modo_listo
set "MODO=SERVIDOR"
set "PUERTO=8001"
set "OTRO_MODO=LOCAL"
set "OTRO_PUERTO=8000"
:modo_listo

echo ============================================================
echo   PORTAL DE SORTEOS - DETENIENDO API - MODO %MODO%
echo ============================================================
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0detener.ps1" -Puerto %PUERTO% -Nombre "API (%MODO%)"
if errorlevel 1 goto :error

rem ------------------------------------------------------------
rem  MySQL: lo usan los dos modos, se apaga solo si el otro esta apagado
call :puerto_en_uso %OTRO_PUERTO%
if not errorlevel 1 (
    echo   MySQL sigue encendido: la API %OTRO_MODO% ^(puerto %OTRO_PUERTO%^) lo esta usando.
    goto :fin
)

set "DBHOST=localhost"
set "DBPORT=3306"
set "DBUSER=root"
set "DBPASS="
if exist "%BACK%\.env" for /f "usebackq eol=# tokens=1,* delims==" %%A in ("%BACK%\.env") do (
    if "%%A"=="DATABASE_HOST" set "DBHOST=%%B"
    if "%%A"=="DATABASE_PORT" set "DBPORT=%%B"
    if "%%A"=="DATABASE_USER" set "DBUSER=%%B"
    if "%%A"=="DATABASE_PASSWORD" set "DBPASS=%%B"
)
set "ES_LOCAL=0"
if /i "%DBHOST%"=="localhost" set "ES_LOCAL=1"
if "%DBHOST%"=="127.0.0.1" set "ES_LOCAL=1"
if "%ES_LOCAL%"=="0" (
    echo   MySQL esta en otro equipo ^(%DBHOST%^): no se apaga desde aqui.
    goto :fin
)

call :puerto_en_uso %DBPORT%
if errorlevel 1 (
    echo   MySQL ya estaba apagado.
    goto :panel
)
if not exist "%XAMPP%\mysql\bin\mysqladmin.exe" (
    echo   No se encontro XAMPP en %XAMPP%. Apague MySQL desde el panel de XAMPP.
    goto :error
)
echo   Apagando MySQL ^(cierre ordenado^)...
rem La contrasena va por variable de entorno y no queda a la vista
set "MYSQL_PWD=%DBPASS%"
"%XAMPP%\mysql\bin\mysqladmin.exe" -h 127.0.0.1 -P %DBPORT% -u %DBUSER% shutdown >nul 2>&1
set "MYSQL_PWD="
set /a ESPERA=0
:esperar_mysql
call :puerto_en_uso %DBPORT%
if errorlevel 1 goto :mysql_apagado
if %ESPERA% geq 30 (
    echo   MySQL no se apago en 30 segundos. Apaguelo desde el panel de XAMPP.
    goto :error
)
ping -n 2 127.0.0.1 >nul
set /a ESPERA+=1
goto :esperar_mysql

:mysql_apagado
echo   OK - MySQL se apago.
rem La ventana que abrio el iniciar de la API, si quedo abierta
taskkill /FI "WINDOWTITLE eq MySQL (XAMPP) - NO CERRAR*" /F >nul 2>&1

:panel
tasklist /FI "IMAGENAME eq xampp-control.exe" 2>nul | find /i "xampp-control.exe" >nul
if not errorlevel 1 (
    taskkill /IM xampp-control.exe /F >nul 2>&1
    echo   OK - Se cerro el panel de XAMPP.
)

:fin
echo.
echo Esta ventana se cierra sola.
timeout /t 4 >nul
exit /b 0

:error
echo.
pause
exit /b 1

:puerto_en_uso
rem Devuelve 0 si hay algo escuchando en el puerto %1, 1 si esta libre
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort %1 -State Listen -ErrorAction SilentlyContinue) { exit 0 } else { exit 1 }"
exit /b %errorlevel%
