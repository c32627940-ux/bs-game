$ErrorActionPreference = 'Stop'

$RepoRoot = Split-Path -Parent $PSScriptRoot
$GameDir = Join-Path $RepoRoot 'offline-game'
if (-not (Test-Path (Join-Path $GameDir 'index.html'))) {
    $FallbackDir = Join-Path $RepoRoot 'dist'
    if (Test-Path (Join-Path $FallbackDir 'index.html')) {
        $GameDir = $FallbackDir
    } else {
        Write-Host ''
        Write-Host 'ERROR: Could not find pre-compiled game files (offline-game\index.html).' -ForegroundColor Red
        Write-Host 'Make sure you extracted the entire ZIP folder before running PLAY_GAME.bat.' -ForegroundColor Yellow
        exit 1
    }
}

$ResolvedGameDir = [System.IO.Path]::GetFullPath($GameDir)
if (-not $ResolvedGameDir.EndsWith([System.IO.Path]::DirectorySeparatorChar)) {
    $ResolvedGameDir += [System.IO.Path]::DirectorySeparatorChar
}

# Pick an available local port
$Tcp = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
$Tcp.Start()
$Port = ([System.Net.IPEndPoint]$Tcp.LocalEndpoint).Port
$Tcp.Stop()

$BaseUrl = "http://localhost:$Port/"
$Listener = New-Object System.Net.HttpListener
$Listener.Prefixes.Add($BaseUrl)
try {
    $Listener.Start()
} catch {
    $BaseUrl = "http://127.0.0.1:$Port/"
    $Listener = New-Object System.Net.HttpListener
    $Listener.Prefixes.Add($BaseUrl)
    $Listener.Start()
}

$MimeTypes = @{
    '.html'  = 'text/html; charset=utf-8'
    '.htm'   = 'text/html; charset=utf-8'
    '.js'    = 'application/javascript; charset=utf-8'
    '.mjs'   = 'application/javascript; charset=utf-8'
    '.css'   = 'text/css; charset=utf-8'
    '.json'  = 'application/json; charset=utf-8'
    '.png'   = 'image/png'
    '.jpg'   = 'image/jpeg'
    '.jpeg'  = 'image/jpeg'
    '.gif'   = 'image/gif'
    '.webp'  = 'image/webp'
    '.svg'   = 'image/svg+xml'
    '.ico'   = 'image/x-icon'
    '.wasm'  = 'application/wasm'
    '.woff'  = 'font/woff'
    '.woff2' = 'font/woff2'
    '.ttf'   = 'font/ttf'
    '.mp3'   = 'audio/mpeg'
    '.wav'   = 'audio/wav'
    '.ogg'   = 'audio/ogg'
    '.txt'   = 'text/plain; charset=utf-8'
}

function Find-ChromiumBrowser {
    $Candidates = @(
        (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:LOCALAPPDATA 'Microsoft\Edge\Application\msedge.exe'),
        (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
        (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
        (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe'),
        (Join-Path $env:ProgramFiles 'BraveSoftware\Brave-Browser\Application\brave.exe'),
        (Join-Path $env:LOCALAPPDATA 'BraveSoftware\Brave-Browser\Application\brave.exe')
    )
    foreach ($Path in $Candidates) {
        if ($Path -and (Test-Path $Path)) {
            return $Path
        }
    }
    return $null
}

$ProfileDir = Join-Path $env:LOCALAPPDATA 'Zone6ATLTrenches\AppProfile'
if (-not (Test-Path $ProfileDir)) {
    New-Item -ItemType Directory -Path $ProfileDir -Force | Out-Null
}

Write-Host ''
Write-Host '======================================================' -ForegroundColor Cyan
Write-Host '   ZONE 6: ATL TRENCHES  -  Desktop Game Launcher     ' -ForegroundColor Yellow
Write-Host '======================================================' -ForegroundColor Cyan
Write-Host "Running local game server at $BaseUrl" -ForegroundColor Gray
Write-Host 'Keep this window open while playing. It closes automatically when you exit the game.' -ForegroundColor Gray
Write-Host ''

$BrowserExe = Find-ChromiumBrowser
$BrowserProc = $null
$LaunchTime = Get-Date

if ($BrowserExe) {
    $ArgsList = @(
        "--app=$BaseUrl",
        '--window-size=1366,768',
        "--user-data-dir=`"$ProfileDir`"",
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-features=TranslateUI'
    )
    $BrowserProc = Start-Process -FilePath $BrowserExe -ArgumentList $ArgsList -PassThru
} else {
    Write-Host 'Microsoft Edge / Chrome not found in standard folders. Opening in your default browser...' -ForegroundColor Yellow
    Write-Host 'Close this window when you finish playing.' -ForegroundColor Yellow
    Start-Process $BaseUrl
}

function Send-StaticResponse($Context) {
    $Request = $Context.Request
    $Response = $Context.Response
    try {
        $RawPath = $Request.Url.AbsolutePath
        if ([string]::IsNullOrWhiteSpace($RawPath) -or $RawPath -eq '/') {
            $RelPath = 'index.html'
        } else {
            $RelPath = [System.Uri]::UnescapeDataString($RawPath.TrimStart('/'))
        }

        $RelPath = $RelPath -replace '/', [System.IO.Path]::DirectorySeparatorChar
        $FullPath = [System.IO.Path]::GetFullPath((Join-Path $ResolvedGameDir $RelPath))

        # Prevent path traversal outside the game folder
        if (-not $FullPath.StartsWith($ResolvedGameDir, [System.StringComparison]::OrdinalIgnoreCase)) {
            $Response.StatusCode = 403
            $Response.OutputStream.Close()
            return
        }

        if (Test-Path $FullPath -PathType Container) {
            $FullPath = Join-Path $FullPath 'index.html'
        }

        if (-not (Test-Path $FullPath -PathType Leaf)) {
            $Response.StatusCode = 404
            $Bytes = [System.Text.Encoding]::UTF8.GetBytes('Not Found')
            $Response.ContentLength64 = $Bytes.Length
            $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
            $Response.OutputStream.Close()
            return
        }

        $Ext = [System.IO.Path]::GetExtension($FullPath).ToLowerInvariant()
        if ($MimeTypes.ContainsKey($Ext)) {
            $Response.ContentType = $MimeTypes[$Ext]
        } else {
            $Response.ContentType = 'application/octet-stream'
        }

        $Response.Headers.Add('Cache-Control', 'no-cache')
        $FileBytes = [System.IO.File]::ReadAllBytes($FullPath)
        $Response.StatusCode = 200
        $Response.ContentLength64 = $FileBytes.Length
        $Response.OutputStream.Write($FileBytes, 0, $FileBytes.Length)
        $Response.OutputStream.Close()
    } catch {
        try { $Response.Abort() } catch {}
    }
}

$WaitOnConsoleIfDetached = $false

try {
    $AsyncResult = $Listener.BeginGetContext($null, $null)
    while ($Listener.IsListening) {
        if ($AsyncResult.AsyncWaitHandle.WaitOne(250)) {
            $Ctx = $null
            try {
                $Ctx = $Listener.EndGetContext($AsyncResult)
            } catch {
                break
            }
            $AsyncResult = $Listener.BeginGetContext($null, $null)
            if ($null -ne $Ctx) {
                Send-StaticResponse $Ctx
            }
        }

        if ($null -ne $BrowserProc -and -not $WaitOnConsoleIfDetached) {
            if ($BrowserProc.HasExited) {
                $Elapsed = ((Get-Date) - $LaunchTime).TotalSeconds
                if ($Elapsed -lt 3.0) {
                    # Browser handed off to an existing instance; keep server alive until user closes launcher
                    $WaitOnConsoleIfDetached = $true
                    Write-Host 'Game window attached to an existing browser session.' -ForegroundColor Yellow
                    Write-Host 'Close this console window (or press Ctrl+C) after you finish playing.' -ForegroundColor Yellow
                } else {
                    break
                }
            }
        }
    }
} finally {
    try {
        if ($Listener.IsListening) {
            $Listener.Stop()
        }
        $Listener.Close()
    } catch {}
}
