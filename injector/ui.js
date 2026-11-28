// AntraxMod: painel de configurações (roda na página do Antrax).
// Fala com o processo principal pelo console (prefixo __ANTRAXMOD__).
(() => {
    if (window.__antraxMod) {
        window.__antraxMod.update(window.__antraxModData);
        return;
    }

    const send = (msg) => console.log('__ANTRAXMOD__' + JSON.stringify(msg));
    let data = window.__antraxModData;
    const pendingReload = new Set();

    const CORES = [
        ['Padrão', null],
        ['Vermelho', '#e11d48'],
        ['Laranja', '#f97316'],
        ['Âmbar', '#f59e0b'],
        ['Verde', '#22c55e'],
        ['Ciano', '#06b6d4'],
        ['Azul', '#3b82f6'],
        ['Roxo', '#8b5cf6'],
        ['Rosa', '#ec4899'],
    ];

    const host = document.createElement('div');
    host.id = 'antraxmod-root';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
<style>
  :host { all: initial; }
  * { box-sizing: border-box; font-family: inherit; }
  .fab {
    position: fixed; z-index: 2147483000; top: 4px;
    left: calc(env(titlebar-area-x, 0px) + env(titlebar-area-width, 100vw) - 34px);
    width: 24px; height: 24px; border-radius: 6px; border: 0; padding: 0;
    display: grid; place-items: center; cursor: pointer;
    background: transparent; color: rgba(255,255,255,.55);
    -webkit-app-region: no-drag; app-region: no-drag;
    transition: background .15s, color .15s;
  }
  .fab:hover { background: rgba(255,255,255,.1); color: #fff; }
  .fab svg { width: 15px; height: 15px; }
  .overlay {
    position: fixed; inset: 0; z-index: 2147483001; display: grid; place-items: center;
    background: rgba(0,0,0,.6); backdrop-filter: blur(2px);
    font: 14px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif;
    animation: fade .15s ease-out;
  }
  .overlay[hidden] { display: none; }
  @keyframes fade { from { opacity: 0 } }
  .panel {
    width: min(560px, calc(100vw - 32px)); max-height: calc(100vh - 80px);
    display: flex; flex-direction: column; overflow: hidden;
    background: var(--card, #161616); color: var(--card-foreground, #fafafa);
    border: 1px solid var(--border, #2a2a2a); border-radius: 12px;
    box-shadow: 0 20px 60px rgba(0,0,0,.5);
  }
  header { display: flex; align-items: center; gap: 10px; padding: 16px 18px; border-bottom: 1px solid var(--border, #2a2a2a); }
  header h1 { margin: 0; font-size: 16px; font-weight: 700; }
  header .ver { font-size: 12px; color: var(--muted-foreground, #a3a3a3); }
  header .x { margin-left: auto; }
  .body { overflow-y: auto; padding: 6px 18px 18px; }
  h2 { margin: 18px 0 8px; font-size: 11px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--muted-foreground, #a3a3a3); }
  .row { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 8px; background: var(--secondary, #222); margin-bottom: 6px; }
  .row .info { flex: 1; min-width: 0; }
  .row .name { font-weight: 600; }
  .row .desc { font-size: 12.5px; color: var(--muted-foreground, #a3a3a3); }
  .row .warn { font-size: 12px; color: var(--status-idle, #f5c542); margin-top: 2px; }
  .empty { font-size: 13px; color: var(--muted-foreground, #a3a3a3); padding: 4px 2px; }
  .switch { position: relative; width: 38px; height: 22px; flex: none; cursor: pointer; }
  .switch input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
  .switch span { position: absolute; inset: 0; border-radius: 99px; background: var(--input, #3a3a3a); transition: background .15s; pointer-events: none; }
  .switch span::after { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform .15s; }
  .switch input:checked + span { background: var(--primary, #e11d48); }
  .switch input:checked + span::after { transform: translateX(16px); }
  .switch input:focus-visible + span { outline: 2px solid var(--ring, #e11d48); outline-offset: 2px; }
  .swatches { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .sw { width: 28px; height: 28px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; padding: 0; outline-offset: 2px; }
  .sw[aria-pressed="true"] { border-color: var(--foreground, #fff); }
  .sw.default { background: conic-gradient(#e11d48, #3b82f6, #8b5cf6, #22c55e, #e11d48); }
  .custom { position: relative; width: 28px; height: 28px; border-radius: 50%; overflow: hidden; border: 2px dashed var(--muted-foreground, #888); }
  .custom input { position: absolute; inset: -8px; width: 44px; height: 44px; border: 0; padding: 0; cursor: pointer; }
  button.btn { border: 1px solid var(--border, #333); background: var(--secondary, #222); color: inherit; padding: 7px 12px; border-radius: 8px; cursor: pointer; font-size: 13px; }
  button.btn:hover { background: var(--accent, #2a2a2a); }
  button.btn.primary { background: var(--primary, #e11d48); border-color: transparent; color: var(--primary-foreground, #fff); }
  button.icon { border: 0; background: transparent; color: inherit; width: 30px; height: 30px; border-radius: 6px; cursor: pointer; font-size: 18px; }
  button.icon:hover { background: var(--secondary, #222); }
  footer { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 12px 18px; border-top: 1px solid var(--border, #2a2a2a); }
  footer label { display: flex; align-items: center; gap: 8px; margin-right: auto; font-size: 13px; color: var(--muted-foreground, #a3a3a3); cursor: pointer; }
  select { background: var(--background, #111); color: inherit; border: 1px solid var(--border, #333); border-radius: 6px; padding: 5px 8px; font-size: 13px; }
  kbd { font: 11px ui-monospace, monospace; padding: 1px 5px; border-radius: 4px; border: 1px solid var(--border, #333); }
</style>
<button class="fab" title="AntraxMod (Ctrl+Shift+P)" aria-label="Abrir configurações do AntraxMod">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
</button>
<div class="overlay" hidden>
  <div class="panel" role="dialog" aria-modal="true" aria-labelledby="amt">
    <header>
      <h1 id="amt">AntraxMod</h1><span class="ver"></span>
      <button class="icon x" aria-label="Fechar">×</button>
    </header>
    <div class="body">
      <h2>Cor de destaque</h2>
      <div class="swatches"></div>
      <h2>Temas</h2>
      <div class="themes"></div>
      <h2>Plugins</h2>
      <div class="plugins"></div>
      <div class="psettings"></div>
    </div>
    <footer>
      <label><span class="switch"><input type="checkbox" class="showbtn"><span></span></span> Botão na barra de título</label>
      <button class="btn folder">Abrir pasta</button>
      <button class="btn reload">Recarregar</button>
    </footer>
  </div>
</div>`;

    const $ = (s) => root.querySelector(s);
    const fab = $('.fab');
    const overlay = $('.overlay');

    function el(tag, props = {}, ...kids) {
        const e = document.createElement(tag);
        Object.assign(e, props);
        e.append(...kids);
        return e;
    }

    function linha(kind, item) {
        const input = el('input', { type: 'checkbox', checked: item.enabled });
        input.setAttribute('aria-label', `${item.enabled ? 'Desativar' : 'Ativar'} ${item.name}`);
        input.addEventListener('change', () => {
            if (kind === 'plugins' && !input.checked) pendingReload.add(item.file);
            else pendingReload.delete(item.file);
            send({ type: 'toggle', kind, file: item.file, enabled: input.checked });
        });
        const info = el('div', { className: 'info' }, el('div', { className: 'name', textContent: item.name }));
        if (item.description) info.append(el('div', { className: 'desc', textContent: item.description }));
        if (pendingReload.has(item.file))
            info.append(el('div', { className: 'warn', textContent: 'Recarregue para desligar por completo.' }));
        return el('div', { className: 'row' }, info, el('label', { className: 'switch' }, input, el('span')));
    }

    function render() {
        $('.ver').textContent = `v${data.version} · Antrax ${data.appVersion}`;
        fab.style.display = data.showButton ? '' : 'none';
        $('.showbtn').checked = data.showButton;

        const sw = $('.swatches');
        sw.replaceChildren();
        for (const [nome, cor] of CORES) {
            const b = el('button', { className: 'sw' + (cor ? '' : ' default'), title: nome });
            if (cor) b.style.background = cor;
            b.setAttribute('aria-label', `Cor ${nome}`);
            b.setAttribute('aria-pressed', String((data.accent || null) === cor));
            b.addEventListener('click', () => send({ type: 'accent', value: cor }));
            sw.append(b);
        }
        const custom = el('input', { type: 'color', value: data.accent || '#e11d48', title: 'Cor personalizada' });
        custom.addEventListener('change', () => send({ type: 'accent', value: custom.value }));
        const isCustom = data.accent && !CORES.some(([, c]) => c === data.accent);
        const wrap = el('label', { className: 'custom', title: 'Cor personalizada' }, custom);
        if (isCustom) wrap.style.borderStyle = 'solid';
        sw.append(wrap);

        for (const kind of ['themes', 'plugins']) {
            const box = $('.' + kind);
            box.replaceChildren();
            if (!data[kind].length)
                box.append(el('div', { className: 'empty', textContent: `Nenhum arquivo em AntraxMod\\${kind}.` }));
            for (const item of data[kind]) box.append(linha(kind, item));
        }
        renderPluginSettings();
        const reload = $('.reload');
        reload.className = 'btn reload' + (pendingReload.size ? ' primary' : '');
    }

    function renderPluginSettings() {
        const box = $('.psettings');
        box.replaceChildren();
        const api = window.AntraxMod;
        if (!api) return;
        for (const group of api.settings.list()) {
            const st = api.settings.store(group.id);
            box.append(el('h2', { textContent: group.title }));
            for (const f of group.fields) {
                let control;
                if (f.type === 'select') {
                    control = el('select');
                    for (const [value, label] of f.options) control.append(el('option', { value, textContent: label }));
                    control.value = st.get(f.key, f.default);
                    control.addEventListener('change', () => st.set(f.key, control.value));
                    control.setAttribute('aria-label', f.label);
                } else {
                    const input = el('input', { type: 'checkbox', checked: !!st.get(f.key, f.default) });
                    input.setAttribute('aria-label', f.label);
                    input.addEventListener('change', () => st.set(f.key, input.checked));
                    control = el('label', { className: 'switch' }, input, el('span'));
                }
                const info = el('div', { className: 'info' }, el('div', { className: 'name', textContent: f.label }));
                if (f.description) info.append(el('div', { className: 'desc', textContent: f.description }));
                box.append(el('div', { className: 'row' }, info, control));
            }
        }
    }
    window.AntraxMod?.on('settingsRegistered', () => render());

    let lastFocus = null;
    function open() {
        lastFocus = document.activeElement;
        send({ type: 'refresh' }); // relê as pastas (arquivos novos aparecem)
        overlay.hidden = false;
        $('.x').focus();
    }
    function close() {
        overlay.hidden = true;
        lastFocus?.focus?.();
    }
    function toggle() {
        overlay.hidden ? open() : close();
    }

    fab.addEventListener('click', open);
    $('.x').addEventListener('click', close);
    overlay.addEventListener('mousedown', (e) => {
        if (e.target === overlay) close();
    });
    overlay.addEventListener('keydown', (e) => {
        e.stopPropagation(); // não deixa o atalho do site pegar as teclas do painel
        if (e.key === 'Escape') close();
    });
    $('.showbtn').addEventListener('change', (e) => send({ type: 'showButton', value: e.target.checked }));
    $('.folder').addEventListener('click', () => send({ type: 'openFolder' }));
    $('.reload').addEventListener('click', () => send({ type: 'reload' }));

    window.__antraxMod = {
        update(d) {
            data = d;
            render();
        },
        toggle,
    };
    render();
    document.body.append(host);
})();
