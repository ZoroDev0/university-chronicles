<#
  Installs everything every project needs, so each one runs on this computer.
  Run it once after cloning, and again after pulling a project with new packages.

    .\setup.ps1                     # everything
    .\setup.ps1 -Only cardify       # only folders whose path contains "cardify"
    .\setup.ps1 -Skip java          # skip a kind: node, python or java

  What it does:
    Node:   npm ci (or pnpm install) from the lockfile, so versions match exactly
    Python: a .venv folder in the project, filled from requirements.txt
    Java:   the project's own Maven wrapper downloads its libraries
  Installed packages stay on this computer; Git ignores them.
  C++ projects need a compiler (see the project README) and have nothing to install.
#>
param(
  [string]$Only = "",
  [ValidateSet("node", "python", "java")][string[]]$Skip = @()
)

$ErrorActionPreference = "Continue"
$root = $PSScriptRoot
$log = Join-Path $root "setup.log"
"Setup started $(Get-Date)" | Set-Content $log
$results = [System.Collections.Generic.List[object]]::new()

function Find-Projects([string]$file) {
  Get-ChildItem -Path $root -Recurse -Filter $file -File -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -notmatch '\\(node_modules|\.venv|venv|_local|\.git|target|dist|\.next)\\' } |
    Where-Object { -not $Only -or $_.DirectoryName -like "*$Only*" } |
    ForEach-Object { $_.DirectoryName } | Sort-Object -Unique
}

function Run-Step([string]$kind, [string]$dir, [scriptblock]$work) {
  $name = $dir.Substring($root.Length + 1)
  Write-Host "[$kind] $name ..." -NoNewline
  "`n===== [$kind] $name" | Add-Content $log
  Push-Location $dir
  try {
    $output = & $work 2>&1
    $ok = $LASTEXITCODE -eq 0
    $output | Out-String | Add-Content $log
  } catch {
    $ok = $false
    $_ | Out-String | Add-Content $log
  } finally {
    Pop-Location
  }
  Write-Host ($(if ($ok) { " done" } else { " FAILED (see setup.log)" })) -ForegroundColor ($(if ($ok) { "Green" } else { "Red" }))
  $results.Add([pscustomobject]@{ Kind = $kind; Project = $name; Result = $(if ($ok) { "ok" } else { "FAILED" }) })
}

# ---- Node ----
if ($Skip -notcontains "node") {
  foreach ($dir in Find-Projects "package.json") {
    if (Test-Path "$dir\pnpm-lock.yaml") { Run-Step "node" $dir { pnpm install --frozen-lockfile } }
    elseif (Test-Path "$dir\package-lock.json") { Run-Step "node" $dir { npm ci --no-audit --no-fund } }
    else { Run-Step "node" $dir { npm install --no-audit --no-fund } }
  }
}

# ---- Python ----
if ($Skip -notcontains "python") {
  $py = if (Get-Command py -ErrorAction SilentlyContinue) { @("py", "-3.11") } else { @("python") }
  foreach ($dir in Find-Projects "requirements.txt") {
    Run-Step "python" $dir {
      if (-not (Test-Path ".venv\Scripts\python.exe")) { & $py[0] $py[1..9] -m venv .venv }
      & .venv\Scripts\python.exe -m pip install --quiet --upgrade pip
      & .venv\Scripts\python.exe -m pip install --quiet -r requirements.txt
    }
  }
}

# ---- Java (Maven wrapper) ----
if ($Skip -notcontains "java") {
  foreach ($dir in Find-Projects "mvnw.cmd") {
    if (-not (Test-Path "$dir\pom.xml")) { continue }
    Run-Step "java" $dir { .\mvnw.cmd -q -B -DskipTests dependency:go-offline }
  }
}

Write-Host ""
$results | Format-Table -AutoSize | Out-String | Tee-Object -Variable table | Write-Host
$table | Add-Content $log
$failed = @($results | Where-Object Result -eq "FAILED").Count
Write-Host "$($results.Count - $failed) installed, $failed failed. Details: setup.log"
if (-not (Get-Command g++ -ErrorAction SilentlyContinue) -and -not (Get-Command cl -ErrorAction SilentlyContinue)) {
  Write-Host "Note: no C++ compiler found. C++ projects need one to build (see their README)." -ForegroundColor Yellow
}
