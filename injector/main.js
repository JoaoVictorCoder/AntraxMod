'use strict';
// AntraxMod (processo principal): temas, plugins, configurações e a ponte com o painel.

const { app, shell, BrowserWindow, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const VERSION = '0.3.0';
const SITE_ORIGIN = 'https://antrax.app.br';
const MOD_DIR = path.join(os.homedir(), 'AntraxMod');
const DIRS = { themes: path.join(MOD_DIR, 'themes'), plugins: path.join(MOD_DIR, 'plugins') };
const EXT = { themes: '.css', plugins: '.js' };
const CONFIG = path.join(MOD_DIR, 'config.json');
const UI_FILE = path.join(__dirname, 'ui.js');
const API_FILE = path.join(__dirname, 'api.js');
// Hosts que os plugins podem acessar por AntraxMod.fetch (edite em config.json -> allowedHosts)
const DEFAULT_HOSTS = ['translate.googleapis.com'];
const MAX_BODY = 2 * 1024 * 1024;
const BRIDGE = '__ANTRAXMOD__';
const DEFAULT_TITLEBAR = '#0b0b0b';
for (const d of Object.values(DIRS)) fs.mkdirSync(d, { recursive: true });

const log = (...a) => console.log('[AntraxMod]', ...a);

// ---------- Configuração ----------
function loadConfig() {
    let c = {};
    try {
        c = JSON.parse(fs.readFileSync(CONFIG, 'utf8'));
    } catch {}
    return {
        disabled: { themes: [], plugins: [], ...(c.disabled || {}) },
        accent: typeof c.accent === 'string' ? c.accent : null,
        showButton: c.showButton !== false,
        allowedHosts: Array.isArray(c.allowedHosts) ? c.allowedHosts : DEFAULT_HOSTS,
    };
}

async function proxyFetch(wc, msg) {
    const reply = (res) =>
        wc.executeJavaScript(`window.AntraxMod?._reply(${Number(msg.id)}, ${JSON.stringify(res)})`).catch(() => {});
    try {
        const url = new URL(msg.url);
        const hosts = loadConfig().allowedHosts;
        if (url.protocol !== 'https:' || !hosts.includes(url.hostname)) {
            return reply({ error: `host não permitido: ${url.hostname} (adicione em allowedHosts no config.json)` });
        }
        const method = ['GET', 'POST'].includes(msg.method) ? msg.method : 'GET';
        const res = await net.fetch(url.toString(), {
            method,
            headers: msg.headers && typeof msg.headers === 'object' ? msg.headers : {},
            body: method === 'POST' && typeof msg.body === 'string' ? msg.body : undefined,
            credentials: 'omit',
        });
        let text = await res.text();
        if (text.length > MAX_BODY) text = text.slice(0, MAX_BODY);
        reply({ ok: res.ok, status: res.status, text });
    } catch (e) {
        reply({ error: String(e?.message || e) });
    }
}
function saveConfig(c) {
    fs.writeFileSync(CONFIG, JSON.stringify(c, null, 2));
}

// ---------- Temas e plugins ----------
/** Lê "@chave valor" dos comentários no começo do arquivo. */
function meta(code) {
    const m = {};
    for (const line of code.split('\n').slice(0, 20)) {
        const r = line.match(/@(name|description|author|version|titlebar)\s+(.+?)\s*(\*\/)?$/);
        if (r) m[r[1]] = r[2];
    }
    return m;
}

function listar(kind, config) {
    let files = [];
    try {
        files = fs.readdirSync(DIRS[kind]).filter((f) => f.toLowerCase().endsWith(EXT[kind])).sort();
    } catch {}
    return files.map((file) => {
        let codigo = '';
        try {
            codigo = fs.readFileSync(path.join(DIRS[kind], file), 'utf8');
        } catch {}
        const m = meta(codigo);
        return {
            file,
            codigo,
            name: m.name || file.replace(/\.[^.]+$/, ''),
            description: m.description || '',
            author: m.author || '',
            titlebar: m.titlebar || null,
            enabled: !config.disabled[kind].includes(file),
        };
    });
}

const HEX = /^#[0-9a-f]{6}$/i;
function accentCss(hex) {
    if (!HEX.test(hex || '')) return '';
    return `:root, :root[data-accent] {
  --brand: ${hex} !important; --ring: ${hex} !important; --primary: ${hex} !important;
  --sidebar-primary: ${hex} !important; --sidebar-ring: ${hex} !important; --chart-1: ${hex} !important;
}`;
}

// ---------- Por janela ----------
const cssKeys = new WeakMap();

function ehSite(url) {
    try {
        return new URL(url).origin === SITE_ORIGIN;
    } catch {
        return false;
    }
}

async function aplicarTemas(wc) {
    const config = loadConfig();
    for (const key of cssKeys.get(wc) ?? []) await wc.removeInsertedCSS(key).catch(() => {});
    const keys = [];
    const temas = listar('themes', config).filter((t) => t.enabled);
    for (const t of temas) keys.push(await wc.insertCSS(t.codigo).catch(() => null));
    const accent = accentCss(config.accent);
    if (accent) keys.push(await wc.insertCSS(accent).catch(() => null));
    cssKeys.set(wc, keys.filter(Boolean));

    // Cor da área dos botões de janela (minimizar/fechar): o último tema ativo com @titlebar decide.
    const titlebar = [...temas].reverse().find((t) => HEX.test(t.titlebar || ''))?.titlebar || DEFAULT_TITLEBAR;
    const win = BrowserWindow.fromWebContents(wc);
    try {
        win?.setTitleBarOverlay({ color: titlebar, symbolColor: '#a1a1aa', height: 32 });
    } catch {}
}

function dadosPainel() {
    const config = loadConfig();
    const limpar = ({ codigo, titlebar, ...resto }) => resto;
    return {
        version: VERSION,
        appVersion: app.getVersion(),
        accent: config.accent,
        showButton: config.showButton,
        themes: listar('themes', config).map(limpar),
        plugins: listar('plugins', config).map(limpar),
    };
}

function rodarPlugin(wc, p) {
    const codigo = `(() => { try {\n${p.codigo}\n} catch (e) { console.error(${JSON.stringify('[AntraxMod] ' + p.file)}, e); } })();`;
    wc.executeJavaScript(codigo).catch((e) => log('plugin', p.file, e.message));
}

function atualizarPainel(wc) {
    wc.executeJavaScript(`window.__antraxMod?.update(${JSON.stringify(dadosPainel())})`).catch(() => {});
}

async function injetar(wc) {
    await aplicarTemas(wc);
    try {
        await wc.executeJavaScript(fs.readFileSync(API_FILE, 'utf8'));
    } catch (e) {
        log('erro na API', e.message);
    }
    let ui = '';
    try {
        ui = fs.readFileSync(UI_FILE, 'utf8');
    } catch (e) {
        log('ui.js não encontrado', e.message);
    }
    if (ui) {
        await wc
            .executeJavaScript(`window.__antraxModData = ${JSON.stringify(dadosPainel())};\n${ui}`)
            .catch((e) => log('erro no painel', e.message));
    }
    for (const p of listar('plugins', loadConfig()).filter((p) => p.enabled)) rodarPlugin(wc, p);
    log('carregado em', wc.getURL());
}

// ---------- Ponte painel -> processo principal ----------
async function tratarMensagem(wc, msg) {
    const config = loadConfig();
    switch (msg?.type) {
        case 'toggle': {
            if (!(msg.kind in DIRS)) return;
            const item = listar(msg.kind, config).find((i) => i.file === msg.file);
            if (!item) return;
            const lista = config.disabled[msg.kind].filter((f) => f !== msg.file);
            if (!msg.enabled) lista.push(msg.file);
            config.disabled[msg.kind] = lista;
            saveConfig(config);
            if (msg.kind === 'themes') await aplicarTemas(wc);
            else if (msg.enabled) rodarPlugin(wc, item);
            break;
        }
        case 'accent':
            config.accent = HEX.test(msg.value || '') ? msg.value : null;
            saveConfig(config);
            await aplicarTemas(wc);
            break;
        case 'showButton':
            config.showButton = !!msg.value;
            saveConfig(config);
            break;
        case 'fetch':
            void proxyFetch(wc, msg);
            return;
        case 'openFolder':
            void shell.openPath(MOD_DIR);
            return;
        case 'reload':
            wc.reload();
            return;
        case 'refresh':
            await aplicarTemas(wc);
            break;
        default:
            return;
    }
    atualizarPainel(wc);
}

app.on('browser-window-created', (_e, win) => {
    const wc = win.webContents;

    wc.on('dom-ready', () => {
        if (ehSite(wc.getURL())) void injetar(wc);
    });

    // Electron novo: (event) com event.message; antigo: (event, level, message, ...)
    wc.on('console-message', (...args) => {
        const texto = typeof args[0]?.message === 'string' ? args[0].message : args[2];
        if (typeof texto !== 'string' || !texto.startsWith(BRIDGE)) return;
        if (!ehSite(wc.getURL())) return;
        try {
            void tratarMensagem(wc, JSON.parse(texto.slice(BRIDGE.length)));
        } catch {}
    });

    wc.on('before-input-event', (event, input) => {
        if (input.type !== 'keyDown') return;
        const key = (input.key || '').toLowerCase();
        if (key === 'f12') {
            event.preventDefault();
            wc.toggleDevTools();
        } else if (input.control && input.shift && key === 'p') {
            event.preventDefault();
            wc.executeJavaScript('window.__antraxMod?.toggle()').catch(() => {});
        } else if (input.control && input.shift && key === 't') {
            event.preventDefault();
            if (ehSite(wc.getURL())) {
                void aplicarTemas(wc).then(() => atualizarPainel(wc));
            }
        } else if (input.control && input.shift && key === 'm') {
            event.preventDefault();
            void shell.openPath(MOD_DIR);
        }
    });
});

log('versão', VERSION);
