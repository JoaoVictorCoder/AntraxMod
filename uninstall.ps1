# Remove o AntraxMod e devolve o Antrax ao original. Precisa rodar como administrador.
$ErrorActionPreference = 'Stop'
$res = 'C:\Program Files\Antrax\resources'
$asar = Join-Path $res 'app.asar'
$orig = Join-Path $res '_app.asar'

Get-Process Antrax -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

if (-not (Test-Path $orig)) { Write-Host 'O AntraxMod não está instalado.'; exit }
if (Test-Path $asar -PathType Container) { Remove-Item $asar -Recurse -Force }
if (Test-Path $asar -PathType Leaf) {
    # O Antrax foi atualizado e já tem um app.asar novo: só limpa o antigo
    Remove-Item $orig -Force
} else {
    Rename-Item $orig 'app.asar'
}
if (Test-Path "$orig.unpacked") { Remove-Item "$orig.unpacked" -Recurse -Force }
Write-Host 'AntraxMod removido. O Antrax voltou ao original.' -ForegroundColor Green
