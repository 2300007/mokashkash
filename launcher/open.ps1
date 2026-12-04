# Mokashkash launcher: starts the local server (if it isn't running) and opens the browser.
#   open.ps1            -> the website
#   open.ps1 -Path /admin -> the admin dashboard
#   open.ps1 -Stop      -> stops the background server
param([string]$Path = '/', [switch]$Stop)

$ErrorActionPreference = 'Stop'
$Root    = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $Root 'backend'
$Dist    = Join-Path $Root 'frontend\dist\index.html'
$Port    = 4000
$Base    = "http://localhost:$Port"
$Log     = Join-Path $Backend 'server.log'

function Test-Server {
  try { (Invoke-WebRequest "$Base/api/health" -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200 } catch { $false }
}
function Show-Error($msg) {
  Add-Type -AssemblyName PresentationFramework
  [System.Windows.MessageBox]::Show($msg, 'Mokashkash', 'OK', 'Error') | Out-Null
}

if ($Stop) {
  $c = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  if ($c) { Stop-Process -Id $c.OwningProcess -Force }
  return
}

if (-not (Test-Server)) {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Show-Error 'Node.js is not installed. Get it from https://nodejs.org'; return }

  # First run (or after `npm run build` was never done): install + build once
  if (-not (Test-Path (Join-Path $Backend 'node_modules')) -or -not (Test-Path (Join-Path $Root 'frontend\node_modules'))) {
    & npm.cmd --prefix $Root run setup *> (Join-Path $Backend 'setup.log')
  }
  if (-not (Test-Path $Dist)) {
    & npm.cmd --prefix $Root run build *> (Join-Path $Backend 'build.log')
  }

  $env:NODE_ENV = 'production'
  Start-Process node -ArgumentList '--disable-warning=ExperimentalWarning', 'src/server.js' `
    -WorkingDirectory $Backend -WindowStyle Hidden -RedirectStandardOutput $Log -RedirectStandardError "$Log.err"

  $ok = $false
  for ($i = 0; $i -lt 40; $i++) { Start-Sleep -Milliseconds 250; if (Test-Server) { $ok = $true; break } }
  if (-not $ok) { Show-Error "The server did not start. Details: $Log.err"; return }
}

Start-Process "$Base$Path"
