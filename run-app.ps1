# ════════════════════════════════════════════════════════════
#  Quick Cuts — Run & Mirror
#  Starts Metro, launches app on phone, mirrors screen to PC
# ════════════════════════════════════════════════════════════

param(
    [switch]$NoBuild,      # Skip APK rebuild, just run Metro + mirror
    [switch]$NoMirror,     # Skip scrcpy mirroring
    [switch]$WithBackend,  # Start local backend (off by default — runs on Droplet)
    [int]$Port = 8081,     # Metro port
    [int]$ApiPort = 3000   # Backend API port
)

# Backend runs on DigitalOcean Droplet (134.209.147.178) by default
$NoBackend = -not $WithBackend

$ErrorActionPreference = "Stop"
$ROOT = $PSScriptRoot
$MOBILE = Join-Path $ROOT "apps\mobile"
$API = Join-Path $ROOT "apps\api"
$ANDROID = Join-Path $MOBILE "android"
$APK = Join-Path $ANDROID "app\build\outputs\apk\debug\app-debug.apk"
$PACKAGE = "com.quickcuts"
$ACTIVITY = "$PACKAGE/.MainActivity"

Write-Host ""
Write-Host "  ╔════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "  ║  Quick Cuts — Run Mobile + Backend    ║" -ForegroundColor Cyan
Write-Host "  ╚════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# ─── 1. Check prerequisites ─────────────────────────────────
function Test-Prerequisites {
    Write-Host "[1/7] Checking prerequisites..." -ForegroundColor Yellow

    # ADB
    if (-not (Get-Command adb -ErrorAction SilentlyContinue)) {
        Write-Host "  ERROR: adb not found. Install Android SDK Platform Tools." -ForegroundColor Red
        exit 1
    }

    # Device
    $devices = adb devices 2>&1 | Select-String "device$"
    if (-not $devices) {
        Write-Host "  ERROR: No Android device found. Connect your phone via USB and enable USB Debugging." -ForegroundColor Red
        exit 1
    }
    $deviceId = ($devices -split '\s+')[0]
    Write-Host "  Device found: $deviceId" -ForegroundColor Green

    # scrcpy (optional)
    if (-not $NoMirror) {
        if (-not (Get-Command scrcpy -ErrorAction SilentlyContinue)) {
            Write-Host "  WARNING: scrcpy not found. Install with: winget install Genymobile.scrcpy" -ForegroundColor DarkYellow
            Write-Host "  Continuing without screen mirroring..." -ForegroundColor DarkYellow
            $script:NoMirror = $true
        } else {
            Write-Host "  scrcpy found" -ForegroundColor Green
        }
    }

    # Node
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Write-Host "  ERROR: node not found." -ForegroundColor Red
        exit 1
    }
    Write-Host "  Node $(node --version)" -ForegroundColor Green
    Write-Host ""
}

# ─── 2. Kill stale processes ────────────────────────────────
function Stop-StaleProcesses {
    Write-Host "[2/7] Cleaning up stale processes..." -ForegroundColor Yellow

    # Kill any existing Metro on our port
    $existing = netstat -ano 2>$null | Select-String ":$Port\s+.*LISTENING"
    if ($existing) {
        foreach ($line in $existing) {
            $processId = ($line -split '\s+')[-1]
            if ($processId -and $processId -ne '0') {
                try {
                    Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
                    Write-Host "  Killed stale process on port $Port (PID $processId)" -ForegroundColor DarkYellow
                } catch {}
            }
        }
        Start-Sleep -Seconds 1
    }

    # Kill any existing backend on API port
    $existingApi = netstat -ano 2>$null | Select-String ":$ApiPort\s+.*LISTENING"
    if ($existingApi) {
        foreach ($line in $existingApi) {
            $processId = ($line -split '\s+')[-1]
            if ($processId -and $processId -ne '0') {
                try {
                    Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
                    Write-Host "  Killed stale process on port $ApiPort (PID $processId)" -ForegroundColor DarkYellow
                } catch {}
            }
        }
        Start-Sleep -Seconds 1
    }

    # Kill any existing scrcpy
    Get-Process -Name "scrcpy" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Write-Host "  Clean" -ForegroundColor Green
    Write-Host ""
}

# ─── 3. Build APK (optional) ────────────────────────────────
function Build-Apk {
    if ($NoBuild) {
        if (Test-Path $APK) {
            Write-Host "[3/7] Skipping build (using existing APK)" -ForegroundColor Yellow
        } else {
            Write-Host "[3/7] No APK found, building..." -ForegroundColor Yellow
            $NoBuild = $false
        }
    }

    if (-not $NoBuild) {
        Write-Host "[3/7] Building debug APK (arm64-v8a)..." -ForegroundColor Yellow
        Push-Location $ANDROID
        try {
            cmd /c "gradlew.bat app:assembleDebug --no-daemon 2>&1"
            if ($LASTEXITCODE -ne 0) {
                Write-Host "  ERROR: Build failed." -ForegroundColor Red
                Pop-Location
                exit 1
            }
            Write-Host "  Build successful" -ForegroundColor Green
        } finally {
            Pop-Location
        }
    }
    Write-Host ""
}

# ─── 4. Install APK ─────────────────────────────────────────
function Install-Apk {
    Write-Host "[4/7] Installing APK on device..." -ForegroundColor Yellow

    if (-not (Test-Path $APK)) {
        Write-Host "  ERROR: APK not found at $APK" -ForegroundColor Red
        Write-Host "  Run without -NoBuild to build first." -ForegroundColor Red
        exit 1
    }

    adb install -r $APK 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  ERROR: Install failed." -ForegroundColor Red
        exit 1
    }
    Write-Host "  Installed" -ForegroundColor Green
    Write-Host ""
}

# ─── 5. Start Backend API ───────────────────────────────────
function Start-Backend {
    if ($NoBackend) {
        Write-Host "[5/7] Backend skipped" -ForegroundColor Yellow
        return $null
    }

    Write-Host "[5/7] Starting backend API (port $ApiPort)..." -ForegroundColor Yellow

    # Ensure Docker containers (PostgreSQL + Redis) are running
    $dockerCmd = Get-Command docker -ErrorAction SilentlyContinue
    if ($dockerCmd) {
        # Check if Docker daemon is actually running
        $dockerRunning = $false
        try {
            docker info 2>&1 | Out-Null
            if ($LASTEXITCODE -eq 0) { $dockerRunning = $true }
        } catch {}

        if (-not $dockerRunning) {
            Write-Host "  Docker daemon not running — launching Docker Desktop..." -ForegroundColor DarkYellow
            $dockerDesktop = "C:\Program Files\Docker\Docker\Docker Desktop.exe"
            if (Test-Path $dockerDesktop) {
                Start-Process $dockerDesktop
                Write-Host "  Waiting for Docker daemon to start..." -ForegroundColor DarkGray
                $maxDockerWait = 90
                $dWaited = 0
                while ($dWaited -lt $maxDockerWait) {
                    Start-Sleep -Seconds 3
                    $dWaited += 3
                    try {
                        docker info 2>&1 | Out-Null
                        if ($LASTEXITCODE -eq 0) {
                            Write-Host "  Docker daemon is ready! (${dWaited}s)" -ForegroundColor Green
                            $dockerRunning = $true
                            break
                        }
                    } catch {}
                    Write-Host "  Still waiting for Docker... (${dWaited}s)" -ForegroundColor DarkGray
                }
                if (-not $dockerRunning) {
                    Write-Host "  ERROR: Docker daemon didn't start in time. Please start Docker Desktop manually." -ForegroundColor Red
                    return $null
                }
            } else {
                Write-Host "  ERROR: Docker Desktop not found. Please start Docker manually." -ForegroundColor Red
                return $null
            }
        }

        Write-Host "  Checking Docker containers..." -ForegroundColor DarkGray
        $pgRunning = docker ps --filter "name=qc_postgres" --filter "status=running" --format "{{.Names}}" 2>$null
        $redisRunning = docker ps --filter "name=qc_redis" --filter "status=running" --format "{{.Names}}" 2>$null
        if (-not $pgRunning -or -not $redisRunning) {
            Write-Host "  Starting PostgreSQL & Redis containers..." -ForegroundColor DarkYellow
            Push-Location $ROOT
            docker compose up -d postgres redis 2>&1 | Out-Null
            Pop-Location
            # Wait for containers to be healthy
            $maxWait = 15
            $waited = 0
            while ($waited -lt $maxWait) {
                Start-Sleep -Seconds 1
                $waited++
                $pgHealth = docker inspect --format='{{.State.Health.Status}}' qc_postgres 2>$null
                $redisHealth = docker inspect --format='{{.State.Health.Status}}' qc_redis 2>$null
                if ($pgHealth -eq 'healthy' -and $redisHealth -eq 'healthy') { break }
            }
            Write-Host "  PostgreSQL & Redis ready" -ForegroundColor Green
        } else {
            Write-Host "  PostgreSQL & Redis already running" -ForegroundColor Green
        }
    } else {
        Write-Host "  WARNING: Docker not found — backend may fail to connect to DB" -ForegroundColor DarkYellow
    }

    # Build NestJS backend
    Write-Host "  Building backend..." -ForegroundColor DarkGray
    Push-Location $API
    npx nest build 2>&1 | Out-Null
    Pop-Location

    # Start NestJS backend in background using node directly
    $mainJs = Join-Path $API "dist\apps\api\src\main.js"
    if (-not (Test-Path $mainJs)) {
        Write-Host "  ERROR: Backend build failed — dist/main.js not found" -ForegroundColor Red
        return $null
    }

    $backendJob = Start-Process -FilePath "node" `
        -ArgumentList $mainJs `
        -WorkingDirectory $API `
        -PassThru -WindowStyle Normal

    Write-Host "  Backend started (PID $($backendJob.Id))" -ForegroundColor Green

    # Wait for backend to be ready
    Write-Host "  Waiting for backend to be ready..." -ForegroundColor DarkGray
    $maxWait = 20
    $waited = 0
    while ($waited -lt $maxWait) {
        Start-Sleep -Seconds 1
        $waited++
        try {
            $null = Invoke-WebRequest -Uri "http://localhost:$ApiPort/api/v1" -TimeoutSec 2 -UseBasicParsing -ErrorAction Stop
            Write-Host "  Backend is ready!" -ForegroundColor Green
            break
        } catch {
            # 404 is fine — means server is responding
            if ($_.Exception.Response.StatusCode.value__ -eq 404) {
                Write-Host "  Backend is ready!" -ForegroundColor Green
                break
            }
        }
    }
    if ($waited -ge $maxWait) {
        Write-Host "  Backend may still be starting, continuing..." -ForegroundColor DarkYellow
    }
    Write-Host ""

    return $backendJob
}

# ─── 6. Start Metro + launch app ────────────────────────────
function Start-MetroAndApp {
    Write-Host "[6/7] Starting Metro bundler (port $Port)..." -ForegroundColor Yellow

    # Set up ADB reverse proxy for Metro
    adb reverse tcp:$Port tcp:$Port 2>&1 | Out-Null
    Write-Host "  ADB reverse proxy: tcp:$Port -> tcp:$Port (Metro)" -ForegroundColor Green
    if ($WithBackend) {
        adb reverse tcp:$ApiPort tcp:$ApiPort 2>&1 | Out-Null
        Write-Host "  ADB reverse proxy: tcp:$ApiPort -> tcp:$ApiPort (API)" -ForegroundColor Green
    }

    # Start Metro in background using cmd.exe (more reliable on Windows)
    $env:NODE_OPTIONS = "--max-old-space-size=4096"
    $metroJob = Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/c", "cd /d `"$MOBILE`" && npx react-native start --port $Port --max-workers 2" `
        -PassThru -WindowStyle Normal

    Write-Host "  Metro started (PID $($metroJob.Id))" -ForegroundColor Green

    # Wait for Metro to be ready
    Write-Host "  Waiting for Metro to be ready..." -ForegroundColor DarkGray
    $maxWait = 30
    $waited = 0
    while ($waited -lt $maxWait) {
        Start-Sleep -Seconds 1
        $waited++
        try {
            $status = Invoke-WebRequest -Uri "http://localhost:$Port/status" -TimeoutSec 2 -UseBasicParsing -ErrorAction SilentlyContinue
            if ($status.StatusCode -eq 200) {
                Write-Host "  Metro is ready!" -ForegroundColor Green
                break
            }
        } catch {}
    }
    if ($waited -ge $maxWait) {
        Write-Host "  WARNING: Metro may not be ready yet, continuing anyway..." -ForegroundColor DarkYellow
    }

    # Launch app
    Write-Host "  Launching Quick Cuts..." -ForegroundColor Green
    adb shell am force-stop $PACKAGE 2>&1 | Out-Null
    adb shell am start -n $ACTIVITY 2>&1 | Out-Null
    Write-Host ""

    return $metroJob
}

# ─── 7. Start scrcpy mirror ─────────────────────────────────
function Start-Mirror {
    if ($NoMirror) {
        Write-Host "[7/7] Screen mirroring skipped" -ForegroundColor Yellow
        return $null
    }

    Write-Host "[7/7] Starting screen mirror (scrcpy)..." -ForegroundColor Yellow

    try {
        # First test that scrcpy can connect
        Write-Host "  Verifying scrcpy can reach device..." -ForegroundColor DarkGray
        $testResult = & scrcpy --version 2>&1
        Write-Host "  scrcpy version: $($testResult | Select-Object -First 1)" -ForegroundColor DarkGray

        # Use cmd /c to launch scrcpy (avoids PowerShell arg parsing issues)
        $scrcpyJob = Start-Process -FilePath "cmd.exe" `
            -ArgumentList "/c", "scrcpy --window-title=`"Quick Cuts - Mirror`" --max-size=1024 --max-fps=60 --stay-awake --no-audio" `
            -PassThru -WindowStyle Normal

        # Give scrcpy a moment to start
        Start-Sleep -Seconds 4

        if ($scrcpyJob.HasExited) {
            Write-Host "  WARNING: scrcpy exited immediately (code $($scrcpyJob.ExitCode))" -ForegroundColor DarkYellow
            Write-Host "  Try running 'scrcpy' manually to see the error" -ForegroundColor DarkYellow
            Write-Host "  Continuing without mirror..." -ForegroundColor DarkYellow
            return $null
        }

        Write-Host "  Mirror started (PID $($scrcpyJob.Id))" -ForegroundColor Green
        Write-Host "  Mirror window should be visible on your desktop" -ForegroundColor Cyan
        Write-Host ""

        return $scrcpyJob
    } catch {
        Write-Host "  ERROR: Failed to start scrcpy: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host "  Try running 'scrcpy' manually in a terminal" -ForegroundColor DarkYellow
        Write-Host "  Continuing without screen mirror..." -ForegroundColor DarkYellow
        Write-Host ""
        return $null
    }
}

# ═════════════════════════════════════════════════════════════
#  Main
# ═════════════════════════════════════════════════════════════
Test-Prerequisites
Stop-StaleProcesses
Build-Apk
Install-Apk
$backendProc = Start-Backend
$metroProc = Start-MetroAndApp
$mirrorProc = Start-Mirror

Write-Host "  ╔════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "  ║        Everything is running!          ║" -ForegroundColor Green
Write-Host "  ╚════════════════════════════════════════╝" -ForegroundColor Green
Write-Host ""
if (-not $NoBackend) {
    Write-Host "  API:    http://localhost:$ApiPort" -ForegroundColor Cyan
}
Write-Host "  Metro:  http://localhost:$Port" -ForegroundColor Cyan
if (-not $NoMirror) {
    Write-Host "  Mirror: scrcpy window" -ForegroundColor Cyan
}
Write-Host ""
Write-Host "  Press Ctrl+C to stop everything..." -ForegroundColor DarkGray
Write-Host ""

# Keep running until Ctrl+C
try {
    while ($true) {
        Start-Sleep -Seconds 5
    }
} finally {
    # Cleanup on exit
    Write-Host ""
    Write-Host "Shutting down..." -ForegroundColor Yellow

    if ($backendProc -and -not $backendProc.HasExited) {
        Stop-Process -Id $backendProc.Id -Force -ErrorAction SilentlyContinue
        Write-Host "  Backend stopped" -ForegroundColor DarkGray
    }
    if ($metroProc -and -not $metroProc.HasExited) {
        Stop-Process -Id $metroProc.Id -Force -ErrorAction SilentlyContinue
        Write-Host "  Metro stopped" -ForegroundColor DarkGray
    }
    if ($mirrorProc -and -not $mirrorProc.HasExited) {
        Stop-Process -Id $mirrorProc.Id -Force -ErrorAction SilentlyContinue
        Write-Host "  Mirror stopped" -ForegroundColor DarkGray
    }

    # Kill any stale processes on the ports
    $stale = netstat -ano 2>$null | Select-String ":$Port\s+.*LISTENING"
    foreach ($line in $stale) {
        $processId = ($line -split '\s+')[-1]
        Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue 2>$null
    }
    $staleApi = netstat -ano 2>$null | Select-String ":$ApiPort\s+.*LISTENING"
    foreach ($line in $staleApi) {
        $processId = ($line -split '\s+')[-1]
        Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue 2>$null
    }

    Write-Host "  Done!" -ForegroundColor Green
}
