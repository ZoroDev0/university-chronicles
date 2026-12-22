# BinBot One-Command Launcher (Starts FastAPI Backend + Vite 3D Frontend)
Write-Host "Starting BinBot Backend (FastAPI on http://127.0.0.1:8000)..." -ForegroundColor Cyan
$backend = Start-Process -FilePath "$PSScriptRoot\..\backend\.venv\Scripts\python.exe" `
  -ArgumentList "-m", "uvicorn", "app.main:app", "--app-dir", "$PSScriptRoot\..\backend", "--host", "127.0.0.1", "--port", "8000" `
  -PassThru -NoNewWindow

Start-Sleep -Seconds 2
Write-Host "Starting BinBot 3D Frontend (Vite on http://localhost:5173)..." -ForegroundColor Green
try {
  npm --prefix "$PSScriptRoot\..\frontend" run dev
} finally {
  if ($backend -and !$backend.HasExited) {
    Stop-Process -Id $backend.Id -Force
  }
}
