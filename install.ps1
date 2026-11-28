# Instala (ou reinstala depois de uma atualização) o AntraxMod. Precisa rodar como administrador.
$ErrorActionPreference = 'Stop'
$res = 'C:\Program Files\Antrax\resources'
$modDir = $PSScriptRoot
$asar = Join-Path $res 'app.asar'
$orig = Join-Path $res '_app.asar'

Write-Host 'Fechando o Antrax...'
Get-Process Antrax -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

if (Test-Path $asar -PathType Leaf) {
    # app.asar é o original (primeira instalação ou o Antrax foi atualizado)
    if (Test-Path $orig) { Remove-Item $orig -Force }
    if (Test-Path "$orig.unpacked") { Remove-Item "$orig.unpacked" -Recurse -Force }
    Rename-Item $asar '_app.asar'
    if (Test-Path "$asar.unpacked") { Copy-Item "$asar.unpacked" "$orig.unpacked" -Recurse }
    New-Item -ItemType Directory $asar | Out-Null
    Write-Host 'Original salvo como _app.asar'
} elseif (-not (Test-Path $orig)) {
    throw 'Não achei o app.asar original. Reinstale o Antrax.'
}

# package.json com o mesmo nome/versão do original (o atualizador e a pasta de login dependem disso)
$tmp = Join-Path $env:TEMP ('antraxmod-' + [guid]::NewGuid())
New-Item -ItemType Directory $tmp | Out-Null
Push-Location $tmp
try { & npx --yes @electron/asar extract-file $orig package.json } finally { Pop-Location }
$pkg = Get-Content (Join-Path $tmp 'package.json') -Raw | ConvertFrom-Json
Remove-Item $tmp -Recurse -Force
$novo = [ordered]@{ name = $pkg.name; productName = $pkg.productName; version = $pkg.version; main = 'index.js' }
[IO.File]::WriteAllText((Join-Path $asar 'package.json'), ($novo | ConvertTo-Json), (New-Object Text.UTF8Encoding $false))
Copy-Item (Join-Path $modDir 'injector\stub.js') (Join-Path $asar 'index.js') -Force

Write-Host "AntraxMod instalado (Antrax $($pkg.version))." -ForegroundColor Green
