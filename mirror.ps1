# ════════════════════════════════════════════════════════════
#  Quick mirror — just opens scrcpy to see your phone on PC
#  Usage: .\mirror.ps1
#         .\mirror.ps1 -Record       # also record to video file
#         .\mirror.ps1 -FullScreen   # start in full screen
# ════════════════════════════════════════════════════════════

param(
    [switch]$Record,       # Record screen to file
    [switch]$FullScreen,   # Start in full screen mode
    [int]$MaxFps = 60,
    [int]$MaxSize = 1024   # Max dimension in px (0 = native)
)

# Check device
$devices = adb devices 2>&1 | Select-String "device$"
if (-not $devices) {
    Write-Host "No device connected. Plug in your phone and enable USB Debugging." -ForegroundColor Red
    exit 1
}

$scrcpyArgs = @(
    "--window-title", "Quick Cuts - Phone Mirror",
    "--max-size", $MaxSize,
    "--max-fps", $MaxFps,
    "--no-audio",
    "--window-borderless"
)

if ($Record) {
    $timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
    $file = "recording_$timestamp.mp4"
    $scrcpyArgs += "--record"
    $scrcpyArgs += $file
    Write-Host "Recording to $file" -ForegroundColor Cyan
}

if ($FullScreen) {
    $scrcpyArgs += "--fullscreen"
}

Write-Host "Starting phone mirror... (close the scrcpy window to stop)" -ForegroundColor Green
scrcpy @scrcpyArgs
