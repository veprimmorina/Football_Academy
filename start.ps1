# KF Malisheva Academy — Nise backend + frontend
# Ekzekuto: Right-click → Run with PowerShell

Write-Host "Ndal proceset e vjetra..." -ForegroundColor Yellow
Get-Process dotnet, node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 3

Write-Host "Nise Backend (http://localhost:5123)..." -ForegroundColor Cyan
Start-Process -FilePath "dotnet" `
    -ArgumentList "run","--no-build","--launch-profile","http" `
    -WorkingDirectory "$PSScriptRoot\backend\FootballAcademy.API" `
    -WindowStyle Minimized

Start-Sleep -Seconds 12

Write-Host "Nise Frontend (http://localhost:5173)..." -ForegroundColor Cyan
$npm = (Get-Command npm.cmd -ErrorAction SilentlyContinue).Source
if (-not $npm) { $npm = "npm.cmd" }
Start-Process -FilePath $npm `
    -ArgumentList "run","dev" `
    -WorkingDirectory "$PSScriptRoot\frontend" `
    -WindowStyle Minimized

Start-Sleep -Seconds 8
Write-Host "Duke hapur shfletuesin..." -ForegroundColor Green
Start-Process "http://localhost:5173"

Write-Host ""
Write-Host "===================================" -ForegroundColor Green
Write-Host " KF Malisheva Academy eshte aktiv!" -ForegroundColor Green
Write-Host "===================================" -ForegroundColor Green
Write-Host " Frontend : http://localhost:5173" -ForegroundColor White
Write-Host " Backend  : http://localhost:5123" -ForegroundColor White
Write-Host " Swagger  : http://localhost:5123/swagger" -ForegroundColor White
Write-Host " Admin    : admin@kfmalisheva.com / Admin#2026" -ForegroundColor White
Write-Host ""
