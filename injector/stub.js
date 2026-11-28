'use strict';
// Fica em C:\Program Files\Antrax\resources\app.asar\index.js.
// Carrega o mod da pasta do usuário (editável sem admin) e depois o Antrax original.
// Se o mod der erro, o Antrax abre normalmente, sem mod.
const path = require('node:path');
const os = require('node:os');
const { app } = require('electron');

try {
    require(path.join(os.homedir(), 'AntraxMod', 'injector', 'main.js'));
} catch (err) {
    console.error('[AntraxMod] falhou ao carregar, abrindo sem mod:', err);
}

const original = path.join(process.resourcesPath, '_app.asar');
const pkg = require(path.join(original, 'package.json'));
app.setAppPath(original);
app.setName(pkg.productName || pkg.name); // mesma pasta de dados = mesmo login
require(path.join(original, pkg.main));
