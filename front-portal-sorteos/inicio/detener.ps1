# Apaga lo que escucha en un puerto del portal y cierra la ventana que lo abrio.
# Solo toca python y node; MySQL no se toca (lo usan los dos modos).
param([int]$Puerto, [string]$Nombre)

$conexiones = Get-NetTCPConnection -LocalPort $Puerto -State Listen -ErrorAction SilentlyContinue
if (-not $conexiones) {
    Write-Host "  $Nombre no estaba encendido (puerto $Puerto libre)."
    exit 0
}

$procesos = @{}
foreach ($p in Get-CimInstance Win32_Process) { $procesos[[int]$p.ProcessId] = $p }

$fallo = $false
foreach ($id in ($conexiones.OwningProcess | Sort-Object -Unique)) {
    $p = $procesos[[int]$id]
    if (-not $p -or $p.Name -notin @('python.exe', 'node.exe')) {
        Write-Host "  El puerto $Puerto lo usa otro programa ($($p.Name)). No se toca."
        $fallo = $true
        continue
    }

    # Hacia arriba: python/node y las ventanas abiertas con "cmd /c" (el acceso .bat y npm).
    # Se detiene en una consola abierta a mano, para no cerrarla.
    $ventanas = @()
    $actual = $procesos[[int]$p.ParentProcessId]
    while ($actual -and $ventanas.Count -lt 10) {
        $esCmd = $actual.Name -eq 'cmd.exe' -and $actual.CommandLine -match '\s/[cC]\s'
        if (-not ($esCmd -or $actual.Name -in @('python.exe', 'node.exe'))) { break }
        $ventanas += $actual
        $actual = $procesos[[int]$actual.ParentProcessId]
    }

    taskkill /PID $id /T /F | Out-Null
    # Sin /T: asi no se cierra MySQL, que la API abre desde su ventana
    foreach ($v in $ventanas) { Stop-Process -Id $v.ProcessId -Force -ErrorAction SilentlyContinue }
}

Start-Sleep -Seconds 1
if (Get-NetTCPConnection -LocalPort $Puerto -State Listen -ErrorAction SilentlyContinue) {
    Write-Host "  No se pudo apagar $Nombre. Cierre su ventana a mano."
    exit 1
}
if ($fallo) { exit 1 }
Write-Host "  OK - $Nombre se apago (puerto $Puerto libre)."
exit 0
